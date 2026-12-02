/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 server-only, ../auth/access, ../employees/data, ./commercial.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: commercialRows, projectCommercial의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {CONTRACT_COLUMNS,MONTH_COLUMNS,DOCUMENT_COLUMNS,type ContractRow,type MonthRow,type ProjectDocument} from './commercial';
/** commercialRows: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function commercialRows<T>(table:string,columns:string,filter?:[string,string]){
 await requireCapability('PROJECT_MANAGE');const client=await employeeClient(),rows:T[]=[];
 for(let offset=0;;offset+=500){let q=client.from(table).select(columns).order('id').range(offset,offset+499);if(filter)q=q.eq(...filter);const {data,error}=await q;if(error)throw new Error('프로젝트 계약 정보를 불러올 수 없습니다.');rows.push(...(data as unknown as Record<string,unknown>[]).map(r=>'amount'in r?{...r,amount:r.amount===null?null:String(r.amount)}:r) as T[]);if(data.length<500)return rows;}
}
/** projectCommercial: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function projectCommercial(projectId:string){
 const contracts=await commercialRows<ContractRow>('project_contract',CONTRACT_COLUMNS,['project_id',projectId]);
 const client=await employeeClient();const assignments=await commercialRows<{id:string}>('project_assignment','id',['project_id',projectId]);
 const months:MonthRow[]=[],documents:ProjectDocument[]=[];
 // Bounded filter batches preserve RLS and avoid loading unrelated commercial rows.
 for(const [table,columns,field,ids,target] of [['assignment_month',MONTH_COLUMNS,'assignment_id',assignments.map(a=>a.id),months],['project_contract_document',DOCUMENT_COLUMNS,'contract_id',contracts.map(c=>c.id),documents]] as const){
 for(let start=0;start<ids.length;start+=64)for(let offset=0;;offset+=500){const {data,error}=await client.from(table).select(columns).in(field,ids.slice(start,start+64)).order('id').range(offset,offset+499);if(error)throw new Error('상업 정보를 불러올 수 없습니다.');(target as unknown[]).push(...data);if(data.length<500)break;}}
 return {contracts,months,documents};
}
