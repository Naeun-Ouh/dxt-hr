/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원 기본정보와 별도 보호되는 인사정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 organization, employee, employee_private_hr, employee_birth_detail.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: EMPLOYEE_COLUMNS, employeeClient, organizations, getEmployee, SearchParams, directoryFilters, employeeDirectory, privateRecord의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import "server-only";
import { ROLES } from "../permissions";
import { notFound } from "next/navigation";
import { createAuthClient } from "../auth/server";
import { requireCapability } from "../auth/access";
import { isUuid } from "./validation";
import type { Employee, EmployeeProfile, Organization } from "./types";
export const EMPLOYEE_COLUMNS = "id,name,english_name,company_email,phone,department_id,title,hire_date,employment_status,work_location,version";
/** employeeClient: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function employeeClient() {
  const client = await createAuthClient();
  if (!client) throw new Error("Employee service unavailable");
  return client;
}
/** organizations: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function organizations(): Promise<Organization[]> {
  await requireCapability("EMPLOYEE_ACCESS", "/organization");
  const { data, error } = await (await employeeClient()).from("organization").select("id,name,parent_id,type,version,responsible_employee_id,responsible_since").order("name");
  if (error) throw new Error("Organization service unavailable");
  return data as Organization[];
}
/** getEmployee: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function getEmployee(id: string): Promise<EmployeeProfile> {
  await requireCapability("EMPLOYEE_ACCESS", "/people");
  if (!isUuid(id)) notFound();
  const { data, error } = await (await employeeClient()).from("employee").select(`${EMPLOYEE_COLUMNS},employee_role(role)`).eq("id", id).maybeSingle();
  if (error) throw new Error("Employee service unavailable");
  if (!data) notFound();
  const { employee_role, ...employee } = data;
  return { ...employee, roles: ROLES.filter(role => employee_role.some(row => row.role === role)) } as EmployeeProfile;
}
export type SearchParams = Record<string, string | string[] | undefined>;
/** directoryFilters: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function directoryFilters(query: SearchParams) {
  const q = (typeof query.q === "string" ? query.q : "").replace(/[^\p{L}\p{N}@.\s_+-]/gu, "").slice(0, 100).trim();
  const department = typeof query.department === "string" && isUuid(query.department) ? query.department : "";
  const status = query.status === "ALL" || query.status === "INACTIVE" ? query.status : "ACTIVE";
  const page = typeof query.page === "string" && /^[1-9]\d{0,5}$/.test(query.page) ? Number(query.page) : 1;
  return { q, department, status, page };
}
/** employeeDirectory: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function employeeDirectory(query: SearchParams) {
  await requireCapability("EMPLOYEE_ACCESS", "/people");
  const filters = directoryFilters(query), pageSize = 8;
  let request = (await employeeClient()).from("employee").select(EMPLOYEE_COLUMNS, { count: "exact" }).order("name").order("id");
  if (filters.status !== "ALL") request = request.eq("employment_status", filters.status);
  if (filters.department) request = request.eq("department_id", filters.department);
  if (filters.q) request = request.or(`name.ilike.*${filters.q}*,company_email.ilike.*${filters.q}*`);
  const { data, error, count } = await request.range((filters.page - 1) * pageSize, filters.page * pageSize - 1);
  if (error) throw new Error("Employee directory unavailable");
  return { employees: data as Employee[], count: count || 0, filters, pageSize };
}
/** privateRecord: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function privateRecord(id: string) {
  await requireCapability("PRIVATE_HR_ACCESS", `/admin/employees/${id}/private`);
  if (!isUuid(id)) notFound();
  const { data, error } = await (await employeeClient()).from("employee_private_hr").select("encrypted_payload,version").eq("employee_id", id).maybeSingle();
  if (error) throw new Error("Private HR service unavailable");
  return data as { encrypted_payload: string; version: number } | null;
}
/** birthRecord: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function birthRecord(id: string) {
  await requireCapability("EMPLOYEE_MANAGE", `/admin/employees/${id}`);
  const { data, error } = await (await employeeClient()).from("employee_birth_detail").select("birth_date_encrypted").eq("employee_id", id).maybeSingle();
  if (error) throw new Error("Birth date service unavailable");
  return data as { birth_date_encrypted: string } | null;
}
