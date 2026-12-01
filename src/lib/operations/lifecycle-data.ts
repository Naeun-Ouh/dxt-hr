/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 입퇴사·공지·경조사 운영.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 leave_today, operation_task.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: lifecycleData의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 입퇴사·공지·경조사 운영: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {notFound} from 'next/navigation';
import {requireCapability} from '../auth/access';
import {can} from '../permissions';
import {isUuid} from '../employees/validation';
import {employeeClient} from '../employees/data';
import {readRows,type Person} from './data';
import {OPERATION_COLUMNS,operationCapability,type OperationCase} from './types';
import {loadLifecycleTasks,type LifecycleTask} from './lifecycle';
import type {ContractStatus} from '../contracts/types';
import type {DocumentType} from '../hr-documents/types';
/** lifecycleData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function lifecycleData(employeeId?:string){
 const principal=await requireCapability('ONBOARDING_MANAGE');
 if(employeeId&&!isUuid(employeeId))notFound();
 const filters:Record<string,string>=employeeId?{employee_id:employeeId}:{};
 const [records,people,day]=await Promise.all([readRows<OperationCase>('operation_case',OPERATION_COLUMNS,filters),readRows<Person>('employee','id,name,hire_date,employment_status,title',employeeId?{id:employeeId}:{}),(await employeeClient()).rpc('leave_today')]);
 if(day.error)throw new Error('기준일을 불러오지 못했습니다.');
 const scoped=records.filter(r=>can(principal,operationCapability(r.kind)));
 if(employeeId&&!people.length)notFound();
 // Reuse RLS-protected operational tables; never fetch task memo or private document content.
 const ids=new Set(scoped.map(r=>r.id));
 const db=await employeeClient();
 const tasks=await loadLifecycleTasks([...ids],async(caseIds,from,to)=>{const {data,error}=await db.from('operation_task').select('id,case_id,type,status').in('case_id',caseIds).order('id').range(from,to);if(error)throw new Error('체크리스트를 불러오지 못했습니다.');return data as LifecycleTask[];});
 if(!employeeId)return {principal,records:scoped,people,tasks:tasks.filter(t=>ids.has(t.case_id)),today:String(day.data)};
 const [assets,transfers,contracts,documents]=await Promise.all([
  can(principal,'ASSET_MANAGE')?readRows<{id:string;model:string;serial_number:string}>('asset','id,model,serial_number',{current_holder_id:employeeId}):[],
  can(principal,'ASSET_MANAGE')?readRows<{id:string;asset_id:string;state:string;sender_id:string;recipient_id:string}>('asset_transfer','id,asset_id,state,sender_id,recipient_id',{sender_id:employeeId,state:'PENDING'}):[],
  can(principal,'EMPLOYMENT_CONTRACT_MANAGE')?readRows<{id:string;status:ContractStatus}>('employment_contract','id,status',{employee_id:employeeId}):[],
  can(principal,'PRIVATE_HR_ACCESS')?readRows<{id:string;document_type:DocumentType;archived_at:string|null}>('employee_hr_document','id,document_type,archived_at',{employee_id:employeeId,ready:true}):[],
 ]);
 return {principal,records:scoped,people,tasks:tasks.filter(t=>ids.has(t.case_id)),today:String(day.data),detail:{assets,transfers,contracts,documents:documents.filter(d=>!d.archived_at)}};
}
