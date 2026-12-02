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
import {loginAs,tokenFor} from './fixtures';
const own=['홈(마이페이지)','조직 / 직원','휴가','경비','내 커리어','증명서 발급','계약','자산'];
test('root is self My Page, legacy alias remains, news and workflows stay reachable',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/?employee_id=10000000-0000-4000-8000-000000000002');
 await expect(page.getByRole('heading',{name:'마이페이지',exact:true})).toBeVisible();await expect(page.locator('.my-page .profile-summary')).toContainText('김테스트');
 await expect(page.getByRole('navigation',{name:'주 메뉴'}).getByRole('link')).toHaveText(own);
 await expect(page.getByRole('navigation',{name:'업무 모드'})).toHaveCount(0);
 await expect(page.locator('.my-page').getByRole('link',{name:'공지사항 회사 공지 확인'})).toHaveAttribute('href','/announcements');
 await expect(page.locator('.my-page .summary-strip')).toContainText('경비');await expect(page.locator('.my-page .summary-strip')).toContainText('현재 보유 장비');
 await page.screenshot({path:'docs/screenshots/issue51-home.png',fullPage:true});
 await page.goto('/me');await expect(page.getByRole('heading',{name:'마이페이지',exact:true})).toBeVisible();
 await page.goto('/leave');for(const href of ['/leave/request','/leave/requests','/leave/team-calendar','/leave/weekend-work','/leave/carryover'])await expect(page.locator(`nav[aria-label="휴가 업무 메뉴"] a[href="${href}"]`)).toBeVisible();
 await page.goto('/');await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('link',{name:'내 커리어',exact:true}).click();await expect(page).toHaveURL(/\/career$/);
 await page.goto('/?workspace=admin');await expect(page.getByRole('navigation',{name:'업무 모드'})).toHaveCount(0);expect((await page.goto('/admin/expenses?workspace=admin'))?.status()).toBe(404);
});
test('leader mode stays team scoped and CEO has ordered management plus own assets',async({page,context})=>{
 await loginAs(context,'leader');await page.goto('/');await page.getByRole('navigation',{name:'업무 모드'}).getByRole('link',{name:'관리 업무'}).click();await expect(page).toHaveURL(/\/leave\/approvals$/);
 await expect(page.getByRole('navigation',{name:'주 메뉴'}).getByRole('link')).toHaveText(['휴가관리']);
 await expect(page.getByRole('navigation',{name:'휴가관리 업무 메뉴'}).getByRole('link',{name:'주말근무 검토'})).toBeVisible();expect((await page.goto('/admin/leave'))?.status()).toBe(404);expect((await page.goto('/admin/expenses'))?.status()).toBe(404);
 await loginAs(context,'ceo');await page.goto('/admin/employees');await expect(page.getByRole('navigation',{name:'주 메뉴'}).getByRole('link')).toHaveText(['급여관리','직원관리','조직관리','휴가관리','경비관리','프로젝트관리','증명서 발급 관리','계약관리','자산관리','환경설정']);await page.screenshot({path:'docs/screenshots/issue51-admin.png',fullPage:true});
 await page.getByRole('navigation',{name:'업무 모드'}).getByRole('link',{name:'내 업무'}).click();await expect(page.locator('.my-page .profile-summary')).toContainText('대표자');await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('link',{name:'자산',exact:true}).click();await expect(page).toHaveURL(/\/assets\/me$/);
 await page.setViewportSize({width:390,height:844});await page.locator('.navigation-panel summary').click();await expect(page.getByRole('navigation',{name:'업무 모드'}).getByRole('link',{name:'관리 업무'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);await page.screenshot({path:'docs/screenshots/issue51-mobile.png',fullPage:true});
});

test('home displays only latest three published titles for employees and managers',async({page,context})=>{
 const prefix='Home-'+crypto.randomUUID(),ids:string[]=[];
 for(let i=0;i<4;i++){const id=crypto.randomUUID();ids.push(id);const response=await context.request.post('http://localhost:54329/rest/v1/rpc/save_announcement',{headers:{Authorization:'Bearer '+tokenFor('admin')},data:{p_id:id,p_title:`${prefix}-${i}`,p_body:'HOME-BODY-PRIVATE-TO-DETAIL',p_publish:true,p_version:0}});expect(response.ok()).toBeTruthy();}
 const draft=await context.request.post('http://localhost:54329/rest/v1/rpc/save_announcement',{headers:{Authorization:'Bearer '+tokenFor('admin')},data:{p_id:crypto.randomUUID(),p_title:prefix+'-DRAFT',p_body:'DRAFT-BODY-MUST-NOT-LEAK',p_publish:false,p_version:0}});expect(draft.ok()).toBeTruthy();
 for(const role of ['employee','admin','ceo']){await loginAs(context,role);await page.goto('/');const news=page.locator('.home-announcements');await expect(news.locator('li')).toHaveCount(3);await expect(news).toContainText(prefix+'-3');await expect(news).not.toContainText(prefix+'-0');await expect(page.locator('.my-page')).not.toContainText(prefix+'-DRAFT');await expect(news).not.toContainText('HOME-BODY');await expect(news.locator('time')).toHaveCount(3);await expect(news.getByRole('link',{name:prefix+'-3',exact:true})).toHaveAttribute('href','/announcements/'+ids[3]);}
});
