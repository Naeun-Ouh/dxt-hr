/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: PAYROLL_COLUMNS, payrollKinds, PayrollValues, PayrollRecord, PayrollView의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 급여 기록의 공통 형식. 금액·근거는 암호화하며 실제 송금과 구분한다. 정책: Issue #67, #35. */
export const PAYROLL_COLUMNS='id,employee_id,period,kind,source_reference,status,included_in,supersedes,encrypted_payload,created_at,actor_id';
export const payrollKinds={PAYROLL:'월 급여',BONUS:'상여',INCENTIVE:'성과급',SALARY_CHANGE:'연봉 변경'} as const;
export interface PayrollValues {base?:number|null;hardship?:number|null;bonus?:number|null;gross:number|null;paid:number|null;paidDate:string|null;effectiveDate:string|null;reason:string;reference:string}
export interface PayrollRecord {id:string;employee_id:string;period:string;kind:keyof typeof payrollKinds;source_reference:string;status:'REVIEW'|'VERIFIED'|'VOID';included_in:string|null;supersedes:string|null;encrypted_payload:string;created_at:string;actor_id:string}
export type PayrollView=Omit<PayrollRecord,'encrypted_payload'> & {values:PayrollValues};
