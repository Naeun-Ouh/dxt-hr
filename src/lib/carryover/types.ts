/**
 * [업무 안내 · Issue #67]
 * 공식 투입 근거에 따른 이월 대상 검토: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const CASE_COLUMNS='id,employee_id,year,state,project_end,version,captured_at,reviewed_at';
export const EVIDENCE_COLUMNS='id,case_id,version,mode,snapshot,actor_id,captured_at';
export const REVIEW_COLUMNS='id,case_id,version,state,note,actor_id,occurred_at';
export const REVIEW_STATES={NEEDS_REVIEW:'근거 검토 중',CONFIRMED:'이월 후보 확인',NOT_ELIGIBLE:'후보 비대상'} as const;
export interface CarryoverCase{id:string;employee_id:string;year:number;state:keyof typeof REVIEW_STATES;project_end:string|null;use_before_year_end?:boolean;version:number;captured_at:string;reviewed_at:string|null}
export interface CarryoverEvidence{id:string;case_id:string;version:number;mode:'NOV30_SNAPSHOT'|'MANUAL_RECONCILIATION';snapshot:{as_of:string;source_reference?:string;verified_project_end?:string;assignments?:{assignment_id:string;project_id:string;project_name:string;customer_name:string;assignment_start:string;assignment_end:string;project_end:string}[]};actor_id:string;captured_at:string}
export interface CarryoverReview{id:string;case_id:string;version:number;state:keyof typeof REVIEW_STATES;note:string;actor_id:string;occurred_at:string}
/** carryoverGuidance: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function carryoverGuidance(c:CarryoverCase){if(c.state==='NOT_ELIGIBLE')return '현재 검토 결과 비대상입니다. 정정이 필요하면 관리자에게 문의하세요.';return (c.use_before_year_end??(c.project_end!==null&&c.project_end<=`${c.year}-12-31`))?'프로젝트 종료 후 남은 휴가를 우선 사용해 주세요. 실제 12월 31일 잔여분만 별도 대조합니다.':'연말까지 프로젝트가 이어집니다. 실제 12월 31일 잔여분을 별도 대조합니다.';}
