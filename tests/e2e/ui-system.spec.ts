/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: DXT Design System v2 공통 화면 표현.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * DXT Design System v2 공통 화면 표현: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures';
const routes = [
 ['employees', '/admin/employees'], ['employee-form', '/admin/employees/new'],
 ['projects', '/admin/projects'], ['expenses', '/admin/expenses'],
 ['assets', '/admin/assets'], ['contracts', '/admin/contracts'], ['seals', '/admin/contracts/seals'],
] as const;
test('enterprise surfaces: desktop and narrow layouts retain accessible controls', async ({page, context}) => {
 await loginAs(context, 'ceo');
 for (const [name, route] of routes) {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(route); await expect(page.locator('h1')).toBeVisible();
  await page.screenshot({path:`docs/screenshots/ui-system/${process.env.UI_BASELINE?'before':'after'}-${name}.png`,fullPage:true});
  if (!process.env.UI_BASELINE) {
   for (const width of [768,390]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1), `${route} at ${width}px`).toBeTruthy();
   }
  }
 }
});
test('employee keyboard navigation and private navigation boundary', async ({page,context}) => {
 await loginAs(context,'employee');await page.goto('/people');
 await page.keyboard.press('Tab');await expect(page.getByRole('link',{name:'본문으로 건너뛰기'})).toBeFocused();
 await expect(page.locator('.sidebar').getByRole('link',{name:'직원 관리',exact:true})).toHaveCount(0);
 await expect(page.locator('.sidebar').getByRole('link',{name:'회사 직인 관리',exact:true})).toHaveCount(0);
});

test('table scroll and form controls remain keyboard operable', async ({page,context}) => {
 await loginAs(context,'ceo');await page.goto('/admin/projects');
 const region=page.getByRole('main').getByRole('region').first();await region.focus();await expect(region).toBeFocused();
 await page.goto('/admin/employees/new');
 const name=page.getByLabel('이름',{exact:true});await name.focus();await expect(name).toBeFocused();
 await expect(name).toHaveAttribute('required','');
 expect(await name.evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThanOrEqual(36);
 const save=page.getByRole('button',{name:'프로필 저장'});await expect(save).toBeEnabled();
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'docs/screenshots/ui-system/after-mobile-form.png',fullPage:true});
});
