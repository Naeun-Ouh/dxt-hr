/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 권한에 따른 메뉴·화면 진입과 공통 작업 공간.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ROLES, Role, ROLE_LABELS, CAPABILITIES, Capability, EXPLICIT_CAPABILITIES, ExplicitCapability, Principal의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const ROLES = ["EMPLOYEE", "TEAM_LEADER", "DIVISION_HEAD", "EXPENSE_ADMIN", "IT_ADMIN", "ADMIN", "CEO"] as const;
export type Role = typeof ROLES[number];
export const ROLE_LABELS: Record<Role, string> = {
  EMPLOYEE: "사원", TEAM_LEADER: "팀장", DIVISION_HEAD: "본부장", EXPENSE_ADMIN: "경비관리자",
  IT_ADMIN: "IT관리자", ADMIN: "관리자", CEO: "대표",
};
export const CAPABILITIES = [
  "PAYROLL_READ", "PAYROLL_MANAGE",
  "HR_CERTIFICATE_MANAGE", "EMPLOYMENT_CONTRACT_MANAGE", "EMPLOYMENT_CONTRACT_PRIVATE_ACCESS", "EMPLOYMENT_CONTRACT_COMPANY_SIGN", "EMPLOYEE_ACCESS", "TEAM_LEAVE_APPROVE", "TEAM_LEAVE_REASON_READ", "TEAM_PROJECT_READ", "TEAM_CAREER_READ", "CAREER_PROFILE_READ", "CAREER_PROFILE_EXPORT", "CAREER_PROFILE_MANAGE",
  "EXPENSE_MANAGE", "ASSET_MANAGE", "WINDOWS_MANAGE", "ACCOUNT_MANAGE", "EMPLOYEE_MANAGE",
  "PROJECT_MANAGE", "LEAVE_MANAGE", "HOLIDAY_MANAGE", "ONBOARDING_MANAGE", "OFFBOARDING_MANAGE",
  "ANNOUNCEMENT_MANAGE", "FAMILY_EVENT_REVIEW", "SETTINGS_MANAGE", "PRIVATE_HR_ACCESS", "WINDOWS_KEY_REVEAL", "ACCOUNT_PASSWORD_REVEAL", "RESIGNATION_REASON_ACCESS",
] as const;
export type Capability = typeof CAPABILITIES[number];
export const EXPLICIT_CAPABILITIES = ["PAYROLL_READ", "PAYROLL_MANAGE","CAREER_PROFILE_READ", "CAREER_PROFILE_EXPORT", "CAREER_PROFILE_MANAGE", "PRIVATE_HR_ACCESS", "WINDOWS_KEY_REVEAL", "ACCOUNT_PASSWORD_REVEAL"] as const;
export type ExplicitCapability = typeof EXPLICIT_CAPABILITIES[number];
export interface Principal {
  id: string;
  name: string;
  roles: Role[];
  grants: ExplicitCapability[];
}
const operational: Capability[] = ["HR_CERTIFICATE_MANAGE","EMPLOYMENT_CONTRACT_MANAGE","EMPLOYEE_MANAGE", "TEAM_LEAVE_APPROVE", "TEAM_LEAVE_REASON_READ", "LEAVE_MANAGE", "HOLIDAY_MANAGE", "EXPENSE_MANAGE", "ASSET_MANAGE", "WINDOWS_MANAGE", "ACCOUNT_MANAGE", "ONBOARDING_MANAGE", "OFFBOARDING_MANAGE", "SETTINGS_MANAGE", "ANNOUNCEMENT_MANAGE"];
const roleCapabilities: Record<Role, readonly Capability[]> = {
  EMPLOYEE: [],
  TEAM_LEADER: ["TEAM_LEAVE_APPROVE", "TEAM_LEAVE_REASON_READ"],
  // 확정 정책: 본부장은 기존 직원 범위를 유지하며 직책만으로 권한을 확대하지 않는다.
  DIVISION_HEAD: [],
  EXPENSE_ADMIN: ["EXPENSE_MANAGE"],
  IT_ADMIN: ["ASSET_MANAGE", "WINDOWS_MANAGE", "ACCOUNT_MANAGE", "WINDOWS_KEY_REVEAL", "ACCOUNT_PASSWORD_REVEAL"],
  ADMIN: operational,
  CEO: [...operational, "PAYROLL_READ", "PAYROLL_MANAGE", "PROJECT_MANAGE", "EMPLOYMENT_CONTRACT_PRIVATE_ACCESS", "EMPLOYMENT_CONTRACT_COMPANY_SIGN", "PRIVATE_HR_ACCESS", "RESIGNATION_REASON_ACCESS", "FAMILY_EVENT_REVIEW"],
};
/** capabilitiesFor: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function capabilitiesFor(principal: Principal): Set<Capability> {
  const capabilities = new Set<Capability>();
  for (const role of principal.roles) {
    if (!ROLES.includes(role)) continue;
    capabilities.add("EMPLOYEE_ACCESS");
    for (const capability of roleCapabilities[role]) capabilities.add(capability);
  }
  // CEO receives PRIVATE_HR_ACCESS by role; ADMIN requires an explicit grant.
  // The database allows at most one non-CEO ADMIN with that grant.
  if (principal.roles.some(role => role === "ADMIN" || role === "CEO")) {
    for (const grant of principal.grants) if (EXPLICIT_CAPABILITIES.includes(grant) && !["PAYROLL_READ", "PAYROLL_MANAGE"].includes(grant)) capabilities.add(grant);
  }
  if (capabilities.has("PRIVATE_HR_ACCESS")) capabilities.add("EMPLOYMENT_CONTRACT_PRIVATE_ACCESS");
  return capabilities;
}
/** can: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function can(principal: Principal, capability: Capability): boolean {
  return capabilitiesFor(principal).has(capability);
}

// Only use records read from the protected membership table, never user_metadata.
/** parseMembership: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function parseMembership(id: string, value: unknown): Principal | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (row.status !== "ACTIVE" || typeof row.display_name !== "string" || !row.display_name.trim()) return null;
  if (!Array.isArray(row.roles) || !row.roles.length || !row.roles.every(role => ROLES.includes(role))) return null;
  if (!Array.isArray(row.capabilities) || !row.capabilities.every(cap => EXPLICIT_CAPABILITIES.includes(cap))) return null;
  return { id, name: row.display_name, roles: [...new Set(row.roles)] as Role[], grants: [...new Set(row.capabilities)] as ExplicitCapability[] };
}
