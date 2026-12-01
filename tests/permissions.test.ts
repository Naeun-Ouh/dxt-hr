/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { can, capabilitiesFor, parseMembership, ROLES, type Principal, type Role } from "../src/lib/permissions";
import { navigationFor, resolveRoute, ROUTES, safeReturnPath } from "../src/lib/routes";
/** person: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const person = (...roles: Role[]): Principal => ({ id: "test", name: "테스트", roles, grants: [] });
test("each role gets employee base and only CEO gets private HR by role", () => {
  for (const role of ROLES) {
    assert(can(person(role), "EMPLOYEE_ACCESS"));
    assert.equal(can(person(role), "PRIVATE_HR_ACCESS"), role === "CEO");
  }
});
test("all 128 role combinations are additive with private HR inherited only from CEO", () => {
  for (let mask = 0; mask < 2 ** ROLES.length; mask++) {
    const roles = ROLES.filter((_, i) => mask & (1 << i));
    const expected = new Set(roles.flatMap(role => [...capabilitiesFor(person(role))]));
    assert.deepEqual(capabilitiesFor(person(...roles)), expected);
    assert.equal(can(person(...roles), "PRIVATE_HR_ACCESS"), roles.includes("CEO"));
    const paths = navigationFor(person(...roles)).map(route => route.path);
    assert.equal(new Set(paths).size, paths.length);
  }
});
test("specialist roles do not acquire unrelated operational or secret access", () => {
  const expected: Partial<Record<Role, string[]>> = {
    TEAM_LEADER: ["/leave/approvals"],
    DIVISION_HEAD: [], EXPENSE_ADMIN: ["/admin/expenses"],
    IT_ADMIN: ["/admin/assets", "/admin/windows-licenses", "/admin/accounts"],
  };
  for (const [role, paths] of Object.entries(expected)) {
    const routes = navigationFor(person(role as Role));
    assert.deepEqual(routes.filter(route => route.capability !== "EMPLOYEE_ACCESS").map(route => route.path).sort(), paths.sort());
  }
  for (const role of ["ADMIN", "CEO", "TEAM_LEADER", "EXPENSE_ADMIN", "DIVISION_HEAD"] as Role[]) {
    assert(!can(person(role), "WINDOWS_KEY_REVEAL"));
    assert(!can(person(role), "ACCOUNT_PASSWORD_REVEAL"));
  }
  assert(can(person("IT_ADMIN"), "WINDOWS_KEY_REVEAL"));
  assert(can(person("CEO"), "RESIGNATION_REASON_ACCESS"));
  assert(!can(person("ADMIN"), "RESIGNATION_REASON_ACCESS"));
});
test("CEO needs no private HR grant; ADMIN needs one; specialist grants are ignored", () => {
  assert(can(person("CEO"), "PRIVATE_HR_ACCESS"));
  assert(!can(person("ADMIN"), "PRIVATE_HR_ACCESS"));
  for (const role of ROLES) {
    const user = { ...person(role), grants: ["PRIVATE_HR_ACCESS"] as const };
    assert.equal(can({ ...user, grants: [...user.grants] }, "PRIVATE_HR_ACCESS"), ["CEO", "ADMIN"].includes(role));
  }
});
test("IT navigation retains personal assets alongside management capability", () => {
  assert(navigationFor(person("IT_ADMIN")).some(route => route.path === "/assets/me"));
  assert(can(person("IT_ADMIN"), resolveRoute("/assets/me")!.capability));
});
test("private deep links cannot fall through to employee management", () => {
  assert.equal(resolveRoute("/admin/employees/user-1/private")?.capability, "PRIVATE_HR_ACCESS");
  assert.equal(resolveRoute("/admin/employees/new")?.capability, "EMPLOYEE_MANAGE");
  for (const path of ["/admin/employees/x/private/extra", "/admin/employees/new/private", "/admin/anything", "/people/anything/extra", "/admin/employees/../private"]) assert.equal(resolveRoute(path), undefined);
  for (const route of ROUTES) assert(resolveRoute(route.path.replace("[id]", "test-id")));
});
test("return URLs allow only known local routes", () => {
  for (const value of ["https://evil.test", "//evil.test", "/\\evil.test", "/%2f%2fevil.test", "/login", "/people?next=evil", ["/people"], null]) assert.equal(safeReturnPath(value), "/");
  assert.equal(safeReturnPath("/leave/request"), "/leave/request");
});
test("invalid and inactive membership records fail closed", () => {
  const valid = { display_name: "테스트", status: "ACTIVE", roles: ["EMPLOYEE"], capabilities: [] };
  assert(parseMembership("id", valid));
  for (const bad of [null, {}, { ...valid, status: "INACTIVE" }, { ...valid, roles: [] }, { ...valid, roles: ["OWNER"] }, { ...valid, capabilities: ["ALL"] }, { ...valid, display_name: " " }]) assert.equal(parseMembership("id", bad), null);
});

test('career reads require self or explicit independent grant',async()=>{
 const {canReadCareerFor}=await import('../src/lib/projects/access');
 const self={id:'a',department_id:'team'},peer={id:'b',department_id:'team'},outside={id:'c',department_id:'other'};
 for(const role of ROLES) {
  assert(canReadCareerFor(person(role),self,self));
  assert.equal(canReadCareerFor(person(role),self,peer),false);
  assert.equal(canReadCareerFor(person(role),self,outside),false);
  assert.equal(canReadCareerFor(person(role),undefined,peer),false);
 }
 assert(!canReadCareerFor(person('TEAM_LEADER','IT_ADMIN'),self,peer));
 assert(canReadCareerFor({...person('ADMIN'),grants:['CAREER_PROFILE_READ']},self,peer));
 assert(!canReadCareerFor({...person('ADMIN'),grants:['PRIVATE_HR_ACCESS']},self,peer));
 assert(!canReadCareerFor(person('TEAM_LEADER'),{...self,department_id:null},{...peer,department_id:null}));
});
