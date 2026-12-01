/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 권한에 따른 메뉴·화면 진입과 공통 작업 공간.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import {loginAs} from './fixtures';
const screens=[['expense','/expenses','employee'],['employee','/admin/employees','ceo'],['project','/admin/projects','ceo'],['asset','/admin/assets','ceo'],['leave','/leave','employee'],['contract','/admin/contracts','ceo']] as const;
test('compact workspace visual evidence and contained responsive tables',async({page,context})=>{
 for(const [name,url,role] of screens){
  await loginAs(context,role);
  for(const width of (process.env.UI_BASELINE?[1440]:[1440,768,390])){
   await page.setViewportSize({width,height:1000});await page.goto(url);await expect(page.locator('h1')).toBeVisible();
   await page.screenshot({path:`docs/screenshots/issue29/${process.env.UI_BASELINE?'before':'after'}-${name}-${width}.png`,fullPage:true});
   if(!process.env.UI_BASELINE)expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${url} ${width}`).toBeTruthy();
  }
 }
});
test('native modal and drawer trap focus, Escape restores focus, row expansion is keyboard operable',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/expenses');
 await page.locator('summary').filter({hasText:'Excel'}).click();
 const trigger=page.getByRole('button',{name:'Excel Import',exact:true});await trigger.click();
 const dialog=page.getByRole('dialog',{name:'Excel 가져오기',exact:true});await expect(dialog).toBeVisible();
 await page.screenshot({path:'docs/screenshots/issue29/after-import-modal.png'});
 for(let i=0;i<10;i++){await page.keyboard.press('Tab');expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBeTruthy();}
 await dialog.getByRole('button',{name:'Excel 가져오기 닫기',exact:true}).focus();await page.keyboard.press('Shift+Tab');expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBeTruthy();
 await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(trigger).toBeFocused();
 await page.getByRole('button',{name:'+ 행 추가',exact:true}).click();
 await page.getByRole('combobox',{name:/행 경비 유형$/}).last().selectOption('FUEL');
 const detail=page.getByRole('button',{name:'이동 상세 입력',exact:true}).last();await detail.click();
 const drawer=page.getByRole('dialog',{name:'이동 상세 입력 / 수정',exact:true});await expect(drawer).toBeVisible();
 await page.screenshot({path:'docs/screenshots/issue29/after-expense-drawer.png'});
 await page.keyboard.press('Escape');await expect(drawer).not.toBeVisible();await expect(detail).toBeFocused();
 await loginAs(context,'ceo');await page.goto('/admin/projects');
 const expand=page.getByRole('button',{name:/투입 인력/}).first();await expand.focus();await page.keyboard.press('Enter');await expect(expand).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('.work-expanded-row')).toBeVisible();await page.keyboard.press('Enter');await expect(expand).toHaveAttribute('aria-expanded','false');
});
test('compact profile tabs and contract filters keep authorization scope',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/people/10000000-0000-4000-8000-000000000001');
 await expect(page.getByRole('navigation',{name:'직원 상세 탭'})).toBeVisible();
 await expect(page.getByRole('link',{name:'인사정보',exact:true})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'프로젝트',exact:true})).toHaveCount(0);await page.getByRole('link',{name:'커리어',exact:true}).last().click();await expect(page).toHaveURL(/tab=career/);
 await page.goto('/contracts/me');await page.getByRole('searchbox',{name:'계약 검색'}).fill('존재하지않는검색');await expect(page.getByText('조건에 맞는 근로계약이 없습니다.')).toBeVisible();
 await expect(page.locator('.sidebar').getByRole('link',{name:'근로계약 관리',exact:true})).toHaveCount(0);
});
test('dense toolbar and contextual employee/asset views retain the main grid',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/expenses');
 expect(await page.locator('.expense-searchbar').evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(80);
 // The new cross-workspace tabs occupy one bounded row; preserve the existing Grid density below them.
 const navigationHeight=await page.locator('.workspace-tabs').evaluate(e=>e.getBoundingClientRect().height+parseFloat(getComputedStyle(e.parentElement!).rowGap));
 expect(navigationHeight).toBeLessThan(64);
 expect(await page.locator('.expense-grid').evaluate(e=>e.getBoundingClientRect().top)-navigationHeight).toBeLessThan(420);
 await loginAs(context,'ceo');await page.goto('/admin/employees');
 await page.getByRole('button',{name:'빠른 보기',exact:true}).first().click();const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
 await expect(dialog.getByText('회사 이메일',{exact:true})).toBeVisible();await page.keyboard.press('Escape');
 await page.goto('/admin/assets');const history=page.getByRole('button',{name:/이력 ▾/}).first();await history.click();
 await expect(page.getByRole('heading',{name:'지급 / 반납 이력'})).toBeVisible();await expect(page.getByRole('heading',{name:'인계 이력'})).toBeVisible();
 await page.setViewportSize({width:390,height:844});await page.goto('/expenses');await expect(page.locator('.navigation-panel')).not.toHaveAttribute('open','');
 await page.locator('.navigation-panel>summary').click();await expect(page.locator('.navigation-panel')).toHaveAttribute('open','');
});
