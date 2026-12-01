/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 입퇴사·공지·경조사 운영.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: OperationKind, TASK_LABELS, TASK_STATES, EVENT_CATEGORIES, OperationCase, OperationTask, TaskOwner, OperationHistory의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 입퇴사·공지·경조사 운영: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export type OperationKind='onboarding'|'offboarding';
export const TASK_LABELS={GMAIL:'Gmail',NOTION:'Notion',M365:'Microsoft 365',DEVICE:'장비 지급',WINDOWS:'Windows 확인',BUSINESS_CARD:'명함',LEAVE_SETUP:'휴가 설정',GUIDE:'사내 안내',SETTLEMENT:'급여/정산 외부 처리 확인'} as const;
export const TASK_STATES={TODO:'대기',IN_PROGRESS:'진행중',DONE:'완료',NOT_APPLICABLE:'해당 없음'} as const;
export const EVENT_CATEGORIES={OWN_MARRIAGE:'본인 결혼',FAMILY_MARRIAGE:'가족 결혼',CHILDBIRTH:'출산',CONDOLENCE:'조의'} as const;
export interface OperationCase{id:string;kind:OperationKind;employee_id:string;resignation_date:string|null;unused_leave_checked:boolean;document_received:boolean;completed_at:string|null;created_at:string;version:number}
export interface OperationTask{id:string;case_id:string;type:keyof typeof TASK_LABELS;status:keyof typeof TASK_STATES;memo:string;version:number}
export interface TaskOwner{task_id:string;employee_id:string}
export interface OperationHistory{id:string;case_id:string;task_id:string|null;action:string;previous_status:string|null;status:string|null;owner_ids:string[]|null;actor_id:string;occurred_at:string}
export interface Announcement{id:string;title:string;body:string;author_id:string;author_name:string;published_at:string|null;version:number}
export interface FamilyRegistration{id:string;employee_id:string;category:keyof typeof EVENT_CATEGORIES;event_date:string;title:string;details:string;created_at:string;version:number}
export interface FamilyPost{registration_id:string;employee_id:string;category:keyof typeof EVENT_CATEGORIES;event_date:string;title:string;body:string;published_at:string;version:number}
export interface BirthdayTemplate{year:number;subject:string;body:string;updated_by:string;version:number}
export interface ResignationDocument{id:string;case_id:string;storage_path:string;filename:string;mime_type:string;byte_size:number;ready:boolean;created_at:string}
export const OPERATION_COLUMNS='id,kind,employee_id,resignation_date,unused_leave_checked,document_received,completed_at,created_at,version';
export const TASK_COLUMNS='id,case_id,type,status,memo,version';
export const HISTORY_COLUMNS='id,case_id,task_id,action,previous_status,status,owner_ids,actor_id,occurred_at';
export const ANNOUNCEMENT_COLUMNS='id,title,body,author_id,author_name,published_at,version';
export const REGISTRATION_COLUMNS='id,employee_id,category,event_date,title,details,created_at,version';
export const POST_COLUMNS='registration_id,employee_id,category,event_date,title,body,published_at,version';
export const TEMPLATE_COLUMNS='year,subject,body,updated_by,version';
export const DOCUMENT_COLUMNS='id,case_id,storage_path,filename,mime_type,byte_size,ready,created_at';
/** operationCapability: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const operationCapability=(kind:OperationKind)=>kind==='onboarding'?'ONBOARDING_MANAGE' as const:'OFFBOARDING_MANAGE' as const;
