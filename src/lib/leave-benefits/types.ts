/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export type BenefitKind='WEEKEND'|'CARRYOVER';
export interface BenefitPlan {kind:BenefitKind;reference:string;source:string|null;employee_id:string;year:number;days:number;valid_from:string;valid_until:string;as_of:string;policy:string;versions:Record<string,number>;details:Record<string,string|number|null>}
export interface BenefitCandidate {key:string;kind:BenefitKind;reference:string;source:string|null;employee:string;label:string}
export interface BenefitOperation {id:string;employee_id:string;kind:BenefitKind;to_source:string;days:number;reason:string;occurred_at:string;plan:BenefitPlan}
export interface BenefitHistory extends BenefitOperation {employee:string;version:number|null;reversed:boolean}
export interface BenefitResult {error?:string;success?:string;plan?:BenefitPlan;operationId?:string}

export interface ApprovedWork {id:string;employee_id:string;work_date:string;indicative_days:number;version:number;employee:string;accountVersion:number|null}
