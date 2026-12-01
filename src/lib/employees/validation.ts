/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원 기본정보와 별도 보호되는 인사정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ../permissions, ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ValidationError, isUuid, validDate, versionFrom, employeeInput, birthInput, privateInput, organizationInput의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { ROLES, type Role } from "../permissions";
import { PRIVATE_FIELDS, type EmployeeInput, type PrivateValues } from "./types";
export class ValidationError extends Error {
  constructor(public fields: Record<string, string>) { super("입력 내용을 확인해 주세요."); }
}
/** isUuid: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
/** validDate: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number(value.slice(0, 4)) >= 1900 && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
/** text: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function text(form: FormData, key: string): string { const value = form.get(key); return typeof value === "string" ? value.trim() : ""; }
/** versionFrom: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function versionFrom(form: FormData): number {
  const value = text(form, "version");
  if (!/^\d{1,9}$/.test(value)) throw new ValidationError({ version: "화면을 새로고침한 후 다시 시도해 주세요." });
  return Number(value);
}
/** employeeInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function employeeInput(form: FormData): EmployeeInput {
  const fields: Record<string, string> = {};
  const submittedRoles = form.getAll("roles");
  if (!submittedRoles.length || submittedRoles.some(role => typeof role !== "string" || !ROLES.includes(role as Role))) fields.roles = "역할을 하나 이상 선택해 주세요.";
  const roles = ROLES.filter(role => submittedRoles.includes(role));
  const read = (key: string, max: number, required = false) => {
    const value = text(form, key);
    if ((required && !value) || value.length > max) fields[key] = required && !value ? "필수 입력 항목입니다." : `${max}자 이내로 입력해 주세요.`;
    return value;
  };
  const name = read("name", 100, true), english_name = read("english_name", 100), company_email = read("company_email", 254, true).toLowerCase();
  const phone = read("phone", 30), title = read("title", 100, true), work_location = read("work_location", 200);
  const department_id = text(form, "department_id"), hire_date = text(form, "hire_date"), employment_status = text(form, "employment_status");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company_email)) fields.company_email = "회사 이메일 형식을 확인해 주세요.";
  if (!validDate(hire_date)) fields.hire_date = "유효한 입사일을 입력해 주세요.";
  if (department_id && !isUuid(department_id)) fields.department_id = "부서를 다시 선택해 주세요.";
  if (!["ACTIVE", "INACTIVE"].includes(employment_status)) fields.employment_status = "근무 상태를 선택해 주세요.";
  if (Object.keys(fields).length) throw new ValidationError(fields);
  return { roles, name, english_name: english_name || null, company_email, phone: phone || null, title, work_location: work_location || null, department_id: department_id || null, hire_date, employment_status: employment_status as "ACTIVE" | "INACTIVE" };
}
/** birthInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function birthInput(form: FormData): string {
  const birth = text(form, "birth_date");
  if (birth && (!validDate(birth) || birth > new Date().toISOString().slice(0, 10))) throw new ValidationError({ birth_date: "유효한 생년월일을 입력해 주세요." });
  return birth;
}
/** privateInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function privateInput(form: FormData, existing: PrivateValues): PrivateValues {
  const values = { ...existing };
  const errors: Record<string, string> = {};
  for (const field of PRIVATE_FIELDS) {
    const value = text(form, field);
    if (value.length > 500) errors[field] = "500자 이내로 입력해 주세요.";
    if (form.get(`clear_${field}`) === "on") values[field] = "";
    else if (value) values[field] = value;
  }
  if (values.resident_registration_number && !/^\d{6}-?\d{7}$/.test(values.resident_registration_number)) errors.resident_registration_number = "주민등록번호 13자리를 확인해 주세요.";
  if (values.salary && !/^\d{1,12}$/.test(values.salary)) errors.salary = "연봉은 원 단위 숫자로 입력해 주세요.";
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return values;
}
/** organizationInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function organizationInput(form: FormData) {
  const name = text(form, "name"), parent_id = text(form, "parent_id"), type = text(form, "type");
  const errors: Record<string, string> = {};
  if (!name || name.length > 100) errors.name = "조직명을 1~100자로 입력해 주세요.";
  if (parent_id && !isUuid(parent_id)) errors.parent_id = "상위 조직을 다시 선택해 주세요.";
  if (type.length > 50) errors.type = "50자 이내로 입력해 주세요.";
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const responsible_employee_id = text(form, "responsible_employee_id"), responsible_since = text(form, "responsible_since");
  if (responsible_employee_id && !isUuid(responsible_employee_id)) errors.responsible_employee_id = "책임자를 다시 선택해 주세요.";
  if (Boolean(responsible_employee_id) !== Boolean(responsible_since) || (responsible_since && !validDate(responsible_since))) errors.responsible_since = "책임자와 적용 시작일을 함께 입력하거나 모두 비워 주세요.";
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return { name, parent_id: parent_id || null, type: type || null, responsible_employee_id: responsible_employee_id || null, responsible_since: responsible_since || null };
}
