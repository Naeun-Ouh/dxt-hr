/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 입퇴사·공지·경조사 운영.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 operation_task_owner, announcement, current_employee_id.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: Person, readRows, operationPeople, operationCases, operationDetail, resignationDocuments, announcements, recentPublishedAnnouncements의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 입퇴사·공지·경조사 운영: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import { notFound } from 'next/navigation';
import { requireCapability } from '../auth/access';
import { employeeClient } from '../employees/data';
import { isUuid } from '../employees/validation';
import { can } from '../permissions';
import { loadTaskOwners } from './owner-pages';
import { OPERATION_COLUMNS,TASK_COLUMNS,HISTORY_COLUMNS,ANNOUNCEMENT_COLUMNS,REGISTRATION_COLUMNS,POST_COLUMNS,TEMPLATE_COLUMNS,DOCUMENT_COLUMNS,operationCapability,type OperationKind,type OperationCase,type OperationTask,type TaskOwner,type OperationHistory,type Announcement,type FamilyRegistration,type FamilyPost,type BirthdayTemplate,type ResignationDocument } from './types';
export interface Person{id:string;name:string;hire_date:string;employment_status:string;title:string}
// Page through PostgREST rather than silently truncating operational history at its row limit.
/** readRows: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function readRows<T>(table:string,columns:string,filters:Record<string,string|number|boolean>={},order='id'):Promise<T[]>{
 const db=await employeeClient(),rows:T[]=[];
 for(let from=0;;from+=500){let query=db.from(table).select(columns).order(order);if(order!=='id'&&columns.split(',').includes('id'))query=query.order('id');for(const [key,value] of Object.entries(filters))query=query.eq(key,value);const {data,error}=await query.range(from,from+499);if(error)throw new Error('운영 정보를 불러오지 못했습니다.');rows.push(...data as T[]);if(data.length<500)return rows;}
}
/** operationPeople: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function operationPeople(){await requireCapability('EMPLOYEE_ACCESS');return readRows<Person>('employee','id,name,hire_date,employment_status,title');}
/** operationCases: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function operationCases(kind:OperationKind){await requireCapability(operationCapability(kind));return readRows<OperationCase>('operation_case',OPERATION_COLUMNS,{kind});}
/** operationDetail: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function operationDetail(kind:OperationKind,id:string){await requireCapability(operationCapability(kind));if(!isUuid(id))notFound();const record=(await readRows<OperationCase>('operation_case',OPERATION_COLUMNS,{id,kind}))[0];if(!record)notFound();
 const [tasks,history]=await Promise.all([readRows<OperationTask>('operation_task',TASK_COLUMNS,{case_id:id}),readRows<OperationHistory>('operation_history',HISTORY_COLUMNS,{case_id:id},'occurred_at')]);
 const db=await employeeClient();
 const owners=await loadTaskOwners(tasks.map(task=>task.id),async(ids,from,to)=>{
  const {data,error}=await db.from('operation_task_owner').select('task_id,employee_id').in('task_id',ids).order('task_id').order('employee_id').range(from,to);
  if(error)throw new Error('운영 담당자를 불러오지 못했습니다.');return data as TaskOwner[];
 });
 return {record,tasks,owners,history};
}
/** resignationDocuments: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function resignationDocuments(id:string){await requireCapability('RESIGNATION_REASON_ACCESS');if(!isUuid(id))notFound();return readRows<ResignationDocument>('resignation_document',DOCUMENT_COLUMNS,{case_id:id,ready:true});}
/** announcements: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function announcements(){await requireCapability('EMPLOYEE_ACCESS');return readRows<Announcement>('announcement',ANNOUNCEMENT_COLUMNS);}
// Home deliberately excludes drafts/future publications even for managers with broader RLS.
/** recentPublishedAnnouncements: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function recentPublishedAnnouncements(){
 await requireCapability('EMPLOYEE_ACCESS');const db=await employeeClient();
 const {data,error}=await db.from('announcement').select('id,title,published_at').lte('published_at',new Date().toISOString()).order('published_at',{ascending:false}).order('id',{ascending:false}).limit(3);
 if(error)throw new Error('공지사항을 불러오지 못했습니다.');
 return data as {id:string;title:string;published_at:string}[];
}
/** announcement: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function announcement(id:string){await requireCapability('EMPLOYEE_ACCESS');if(!isUuid(id))notFound();const row=(await readRows<Announcement>('announcement',ANNOUNCEMENT_COLUMNS,{id}))[0];if(!row)notFound();return row;}
/** familyPosts: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function familyPosts(){await requireCapability('EMPLOYEE_ACCESS');return readRows<FamilyPost>('family_post',POST_COLUMNS,{},'registration_id');}
/** familyRegistrations: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function familyRegistrations(review=false){const principal=await requireCapability(review?'FAMILY_EVENT_REVIEW':'EMPLOYEE_ACCESS');const db=await employeeClient();if(review&&can(principal,'FAMILY_EVENT_REVIEW'))return readRows<FamilyRegistration>('family_registration',REGISTRATION_COLUMNS);
 const {data,error}=await db.rpc('current_employee_id');if(error)throw new Error('직원 정보를 불러오지 못했습니다.');return data?readRows<FamilyRegistration>('family_registration',REGISTRATION_COLUMNS,{employee_id:data}):[];
}
/** familyRegistration: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function familyRegistration(id:string,review=false){await requireCapability(review?'FAMILY_EVENT_REVIEW':'EMPLOYEE_ACCESS');if(!isUuid(id))notFound();
 const filters:Record<string,string>={id};if(!review){const {data:own,error}=await(await employeeClient()).rpc('current_employee_id');if(error||!own)notFound();filters.employee_id=own;}
 const row=(await readRows<FamilyRegistration>('family_registration',REGISTRATION_COLUMNS,filters))[0];if(!row)notFound();return row;
}
/** birthdayTemplate: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function birthdayTemplate(year:number){await requireCapability('SETTINGS_MANAGE');return (await readRows<BirthdayTemplate>('birthday_template',TEMPLATE_COLUMNS,{year},'year'))[0];}
