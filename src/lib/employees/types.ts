/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원 기본정보와 별도 보호되는 인사정보.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ../permissions.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: EMPLOYEE_ROLE_LABELS, Employee, EmployeeProfile, Organization, PRIVATE_FIELDS, PrivateField, PrivateValues, PRIVATE_LABELS의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { ROLE_LABELS, type Role } from "../permissions";
export const EMPLOYEE_ROLE_LABELS = { ...ROLE_LABELS, EMPLOYEE: "일반 직원" };
export interface Employee {
  id: string; name: string; english_name: string | null; company_email: string;
  phone: string | null; department_id: string | null; title: string; hire_date: string;
  employment_status: "ACTIVE" | "INACTIVE"; work_location: string | null; version: number;
}
export interface EmployeeProfile extends Employee { roles: Role[] }
export interface Organization { responsible_employee_id?: string | null; responsible_since?: string | null; id: string; name: string; parent_id: string | null; type: string | null; version: number }
export const PRIVATE_FIELDS = ["resident_registration_number", "address", "bank_name", "bank_account", "salary", "emergency_contact"] as const;
export type PrivateField = typeof PRIVATE_FIELDS[number];
export type PrivateValues = Record<PrivateField, string>;
export const PRIVATE_LABELS: Record<PrivateField, string> = {
  resident_registration_number: "주민등록번호", address: "주소", bank_name: "은행", bank_account: "계좌번호", salary: "연봉", emergency_contact: "긴급연락처",
};
/** emptyPrivate: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const emptyPrivate = (): PrivateValues => ({ resident_registration_number: "", address: "", bank_name: "", bank_account: "", salary: "", emergency_contact: "" });
export interface FormState { error?: string; fields?: Record<string, string>; success?: string }
export type EmployeeInput = Omit<EmployeeProfile, "id" | "version">;
