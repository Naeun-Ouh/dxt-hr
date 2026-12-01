/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 급여 기록의 공통 형식. 금액·근거는 암호화하며 실제 송금과 구분한다. 정책: Issue #67, #35. */
export const PAYROLL_COLUMNS='id,employee_id,period,kind,source_reference,status,included_in,supersedes,encrypted_payload,created_at,actor_id';
export const payrollKinds={PAYROLL:'월 급여',BONUS:'상여',INCENTIVE:'성과급',SALARY_CHANGE:'연봉 변경'} as const;
export interface PayrollValues {gross:number|null;paid:number|null;paidDate:string|null;effectiveDate:string|null;reason:string;reference:string}
export interface PayrollRecord {id:string;employee_id:string;period:string;kind:keyof typeof payrollKinds;source_reference:string;status:'REVIEW'|'VERIFIED'|'VOID';included_in:string|null;supersedes:string|null;encrypted_payload:string;created_at:string;actor_id:string}
export type PayrollView=Omit<PayrollRecord,'encrypted_payload'> & {values:PayrollValues};
