/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ../../src/lib/permissions.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: cases, idFor, tokenFor, loginAs의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type { BrowserContext } from "@playwright/test";
import type { Role, ExplicitCapability } from "../../src/lib/permissions";
export const cases: Record<string, { roles: Role[]; capabilities?: ExplicitCapability[]; status?: string }> = {
  employee: { roles: ["EMPLOYEE"] }, leader: { roles: ["EMPLOYEE", "TEAM_LEADER"] },
  division: { roles: ["DIVISION_HEAD"] }, expense: { roles: ["EXPENSE_ADMIN"] },
  it: { roles: ["IT_ADMIN"] }, admin: { roles: ["ADMIN"] }, ceo: { roles: ["CEO"] },
  designated: { roles: ["ADMIN"], capabilities: ["PRIVATE_HR_ACCESS"] },
  privateCeo: { roles: ["CEO"], capabilities: ["PRIVATE_HR_ACCESS"] },
  combined: { roles: ["EMPLOYEE", "TEAM_LEADER", "EXPENSE_ADMIN", "IT_ADMIN"] },
  inactive: { roles: ["ADMIN"], status: "INACTIVE" }, unprovisioned: { roles: [] },
  careerAdmin: {roles:["ADMIN"]},
  payrollAdmin:{roles:["ADMIN"]}, payrollReader:{roles:["ADMIN"]},
};
/** idFor: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function idFor(name: string) { return `00000000-0000-4000-8000-${String(Object.keys(cases).indexOf(name) + 1).padStart(12, "0")}`; }
/** tokenFor: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function tokenFor(name: string) {
  const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: idFor(name), exp: 4102444800, role: "authenticated" })}.fixture-signature`;
}
/** loginAs: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function loginAs(context: BrowserContext, name: string) {
  await context.clearCookies();
  await context.addCookies([{ name: "sb-localhost-auth-token", value: "base64-" + Buffer.from(JSON.stringify({
    access_token: tokenFor(name), refresh_token: `refresh-${name}`, token_type: "bearer", expires_at: 4102444800,
    user: { id: idFor(name), app_metadata: {}, user_metadata: { roles: ["CEO"], capabilities: ["PRIVATE_HR_ACCESS"] }, aud: "authenticated" },
  })).toString("base64url"), domain: "localhost", path: "/" }]);
}
