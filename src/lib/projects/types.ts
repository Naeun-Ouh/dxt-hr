/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: STATUSES, Status, Project, Assignment, Extension, Career, PROJECT_COLUMNS, ASSIGNMENT_COLUMNS의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const STATUSES = { PLANNED: "예정", ACTIVE: "진행 중", COMPLETED: "종료" } as const;
export type Status = keyof typeof STATUSES;
export interface Project { catalog_visible?: boolean; archived_at?: string | null; id: string; customer_name: string; name: string; start_date: string; current_end_date: string; pm_employee_id: string; work_location: string; status: Status; version: number }
export interface Assignment { id: string; project_id: string; employee_id: string; start_date: string; end_date: string; role: string; status: Status; version: number }
export interface Extension { id: string; project_id: string; previous_end_date: string; new_end_date: string; reason: string | null; changed_at: string; changed_by: string | null; changed_by_name: string }
export interface Career { id: string; employee_id: string; assignment_id: string; job_function: string; role: string; responsibilities: string; skills: string[]; version: number }
export const PROJECT_COLUMNS = 'id,customer_name,name,start_date,current_end_date,pm_employee_id,work_location,status,version,archived_at,catalog_visible';
export const ASSIGNMENT_COLUMNS = 'id,project_id,employee_id,start_date,end_date,role,status,version';
export const CAREER_COLUMNS = 'id,employee_id,assignment_id,job_function,role,responsibilities,skills,version';
export const EXTENSION_COLUMNS = 'id,project_id,previous_end_date,new_end_date,reason,changed_at,changed_by,changed_by_name';
/** isCurrent: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function isCurrent(a: Assignment, today: string) { return a.status === 'ACTIVE' && a.start_date <= today && a.end_date >= today; }
/** todayInSeoul: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function todayInSeoul() { return new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date()); }
