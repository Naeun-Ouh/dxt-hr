/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures, ../../src/lib/routes, ../../src/lib/expenses/validation.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { test, expect } from "@playwright/test";
import { loginAs, cases } from "./fixtures";
import { ROUTES } from "../../src/lib/routes";
import {today} from "../../src/lib/expenses/validation";
const employeePaths = ["/", "/people", "/leave", "/expenses", "/career", "/certificates/me", "/contracts/me", "/assets/me"];
const additions: Record<string, string[]> = {employee:[],leader:[],division:[],expense:[],it:[],combined:[]};
for (const [name] of Object.entries(additions)) {
  test(`${name}: exact rendered navigation, assets and screenshot`, async ({ page, context }) => {
    await loginAs(context, name);
    await page.goto("/people");
    const expected = [...employeePaths].sort();
    expect((await page.locator('nav[aria-label="주 메뉴"] a').evaluateAll(links => links.map(a => a.getAttribute("href")))).sort()).toEqual(expected);
    await expect(page.getByRole("link", { name: "조직 / 직원", exact: true })).toHaveAttribute("aria-current", "page");
    const images = await page.locator("img").evaluateAll(images => images.map(element => { const img = element as HTMLImageElement; return ({ loaded: img.complete && img.naturalWidth > 0, width: img.width, naturalWidth: img.naturalWidth, height: img.height, naturalHeight: img.naturalHeight }); }));
    expect(images.every(img => img.loaded && Math.abs(img.width / img.height - img.naturalWidth / img.naturalHeight) < 0.01)).toBe(true);
    expect(await page.locator(".sidebar").evaluate(el => el.getBoundingClientRect().width)).toBe(208);
    expect(await page.locator(".top-header").evaluate(el => el.getBoundingClientRect().height)).toBe(48);
    await page.screenshot({ path: `docs/screenshots/sidebar-${name}.png`, fullPage: true });
  });
}
test("anonymous, inactive, unprovisioned and tampered sessions are denied", async ({ page, context }) => {
  for (const name of [null, "inactive", "unprovisioned", "forged-admin"]) {
    await context.clearCookies();
    if (name) await loginAs(context, name);
    await page.goto("/admin/employees");
    await expect(page).toHaveURL(/\/login\?next=/);
    await expect(page.locator(".sidebar")).toHaveCount(0);
  }
});
test("employee cannot directly request any restricted route even with forged user_metadata", async ({ page, context }) => {
  await loginAs(context, "employee");
  for (const route of ROUTES.filter(route => route.capability !== "EMPLOYEE_ACCESS")) {
    const response = await page.goto(route.path.replace("[id]", "test-person"));
    expect(response!.status(), route.path).toBe(404);
    await expect(page.locator(".sidebar")).toHaveCount(0);
  }
});
test("specialists and multi-role users cannot reach unrelated admin or private HR pages", async ({ page, context }) => {
  for (const [name, denied] of Object.entries({ leader: ["/admin/expenses", "/admin/assets"], division: ["/leave/approvals", "/admin/expenses"], expense: ["/leave/approvals", "/admin/accounts"], it: ["/admin/expenses", "/leave/approvals"], combined: ["/admin/employees"] })) {
    await loginAs(context, name);
    for (const path of [...denied, "/admin/employees/10000000-0000-4000-8000-000000000001/private"]) expect((await page.goto(path))!.status()).toBe(404);
  }
});
test("CEO reaches private HR by role while ADMIN requires the designated grant", async ({ page, context }) => {
  for (const name of ["admin", "ceo", "designated", "privateCeo"]) {
    await loginAs(context, name);
    for (const path of ["/admin/employees", "/admin/expenses", "/admin/accounts"]) expect((await page.goto(path))!.status()).toBe(200);
    expect((await page.goto("/admin/projects/30000000-0000-4000-8000-000000000001"))!.status()).toBe(cases[name].roles.includes("CEO")?200:404);
    const hasPrivateHr = cases[name].roles.includes("CEO") || Boolean(cases[name].capabilities?.includes("PRIVATE_HR_ACCESS"));
    await page.goto("/admin/employees/10000000-0000-4000-8000-000000000001");
    await expect(page.getByRole("link", { name: "인사정보", exact: true })).toHaveCount(hasPrivateHr ? 1 : 0);
    expect((await page.goto("/admin/employees/10000000-0000-4000-8000-000000000001/private"))!.status()).toBe(hasPrivateHr ? 200 : 404);
  }
});
test("RSC requests, unknown descendants and privilege-shaped query strings fail closed", async ({ context, page }) => {
  await loginAs(context, "employee");
  const response = await context.request.get("/admin/employees/10000000-0000-4000-8000-000000000001/private", { headers: { RSC: "1" } });
  // Next streams RSC errors with HTTP 200; the server error digest must reject rendering.
  const flight = await response.text();
  expect(flight).toContain('NEXT_HTTP_ERROR_FALLBACK;404');
  expect(flight).not.toContain('HR Private');
  expect(flight).not.toContain('인사정보');
  expect(flight).not.toContain('sidebar');
  expect((await page.goto("/people/admin"))!.status()).toBe(404);
  expect((await page.goto("/admin/expenses?role=CEO&PRIVATE_HR_ACCESS=true"))!.status()).toBe(404);
});
test("navigation, home shortcuts, logout and responsive layout work", async ({ page, context }) => {
  await loginAs(context, "admin");
  await page.goto("/");
  await page.screenshot({ path: "docs/screenshots/frame-01-shell.png", fullPage: true });
  await page.getByRole('navigation',{name:'업무 모드'}).getByRole('link',{name:'관리 업무'}).click();
  await expect(page.getByRole("heading", { name: "직원 관리", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("summary").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: "docs/screenshots/mobile-shell.png", fullPage: true });
  await page.getByRole("button", { name: "로그아웃", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login\?next=/);
});
test("login and callback reject missing OAuth code and unsafe return URL", async ({ page }) => {
  await page.goto("/auth/callback?next=https://evil.test");
  await expect(page).toHaveURL("http://localhost:3100/login?error=signin");
  await page.goto("/login?next=//evil.test");
  await expect(page.locator('input[name="next"]')).toHaveValue("/");
  await page.screenshot({ path: "docs/screenshots/login.png", fullPage: true });
});

test("Google OAuth shell exchanges PKCE code and returns to the requested page", async ({ page }) => {
  await page.goto("/login?next=/career");
  await page.getByRole("button", { name: "Google 계정으로 로그인" }).click();
  await expect(page).toHaveURL("http://localhost:3100/career");
  await expect(page.getByRole("heading", { name: "내 커리어 프로필", exact: true })).toBeVisible();
  await expect(page.locator('nav[aria-label="주 메뉴"] a[href="/admin/employees"]')).toHaveCount(0);
});

test('request-scoped auth cache never survives session replacement or deactivation', async ({page,context})=>{
 await loginAs(context,'admin');
 expect((await page.goto('/admin/expenses'))!.status()).toBe(200);
 await loginAs(context,'employee');
 expect((await page.goto('/admin/expenses'))!.status()).toBe(404);
 await page.goto('/expenses');
 await expect(page.getByRole('heading',{name:'경비관리',exact:true})).toBeVisible();
 await loginAs(context,'inactive');
 await page.goto('/expenses');
 await expect(page).toHaveURL(/\/login\?next=/);
 await expect(page.locator('.sidebar')).toHaveCount(0);
});

test('private navigation gives immediate feedback while the authorized server response is pending',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/people');
 await page.route('**/expenses?*',async route=>{await new Promise(resolve=>setTimeout(resolve,700));await route.continue();});
 await page.getByRole('navigation',{name:'주 메뉴',exact:true}).getByRole('link',{name:'경비',exact:true}).click();
 await expect(page.getByRole('status',{name:'화면 이동 중'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'경비관리',exact:true})).toBeVisible();
 await expect(page.getByRole('status',{name:'화면 이동 중'})).toHaveCount(0);
});

test('an already-open expense Grid reauthorizes save after account deactivation',async({page,context})=>{
 const month=today().slice(0,7);
 await loginAs(context,'employee');await page.goto('/expenses?month='+month);
 await page.getByLabel('1행 사용처',{exact:true}).fill('비활성 계정의 저장 시도');
 await loginAs(context,'inactive');await page.getByRole('button',{name:'일괄 저장',exact:true}).click();
 await expect(page).toHaveURL(/\/login\?next=/);
 await loginAs(context,'employee');await page.goto('/expenses?month='+month);
 await expect(page.getByLabel('1행 사용처',{exact:true})).not.toHaveValue('비활성 계정의 저장 시도');
});
