/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 로그인한 직원의 업무 현황.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 로그인한 직원의 업무 현황: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import {loginAs,tokenFor} from './fixtures';
const self='10000000-0000-4000-8000-000000000001',peer='10000000-0000-4000-8000-000000000002';
test('my page ignores forged identity and links only self-service data with compact responsive layout',async({page,context})=>{
 await context.request.post('http://localhost:54329/rest/v1/rpc/save_asset',{headers:{Authorization:'Bearer '+tokenFor('admin')},data:{p_id:crypto.randomUUID(),p_expected_version:0,p_values:{type:'NOTEBOOK',manufacturer:'DXT',model:'My Page test device',serial_number:'MY-PAGE-'+crypto.randomUUID(),status:'IN_USE',current_holder_id:self}}});
 await loginAs(context,'employee');const ownContracts=await context.request.get('http://localhost:54329/rest/v1/employment_contract?select=id&employee_id=eq.'+self+'&status=in.(SENT,VIEWED)',{headers:{Authorization:'Bearer '+tokenFor('employee')}});const pending=(await ownContracts.json()).length;await page.goto('/me?employee_id='+peer+'&user_id='+peer);
 await expect(page.getByRole('heading',{name:'마이페이지',exact:true})).toBeVisible();await expect(page.locator('.my-page .profile-summary')).toContainText('김테스트');await expect(page.locator('.my-page')).not.toContainText('이동료');
 await expect(page.locator('.my-page').getByRole('link',{name:'내 인사서류',exact:false})).toHaveAttribute('href',`/people/${self}?tab=documents`);
 for(const text of ['900102-1234567','000-test-123','50000000','테스트 전용 주소','PRIVATE-SERIAL-002'])await expect(page.locator('.my-page')).not.toContainText(text);
 await expect(page.locator('.my-page .summary-strip').getByRole('link',{name:`직원 서명 필요 ${pending}건`})).toBeVisible();
 await page.screenshot({path:'docs/screenshots/issue45-my-page.png',fullPage:true});
 for(const width of [768,390]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);}
 await page.screenshot({path:'docs/screenshots/issue45-my-page-mobile.png',fullPage:true});
 await page.goto('/people/'+self+'?tab=assets');await expect(page.getByRole('region',{name:'직원 현재 장비'})).toContainText('My Page test device');await expect(page.locator('main')).not.toContainText('PRIVATE-SERIAL-002');await page.screenshot({path:'docs/screenshots/issue45-own-assets.png',fullPage:true});
 const denied=await context.request.get('http://localhost:54329/rest/v1/asset?select=id,serial_number&current_holder_id=eq.'+peer,{headers:{Authorization:'Bearer '+tokenFor('employee')}});expect(await denied.json()).toEqual([]);
});
test('peer profile hides assets and direct asset tab is denied to employee and team leader',async({page,context})=>{
 for(const role of ['employee','leader','expense']){await loginAs(context,role);await page.goto('/people/'+(role==='expense'?self:peer));await expect(page.getByRole('navigation',{name:'직원 상세 탭'}).getByRole('link',{name:'장비',exact:true})).toHaveCount(0);const response=await page.goto('/people/'+(role==='expense'?self:peer)+'?tab=assets');expect(response?.status()).toBe(404);await expect(page.locator('main')).not.toContainText('PRIVATE-SERIAL-002');}
});
test('additive CEO stays self-scoped and asset manager retains profile access; unlinked admin stays empty',async({page,context})=>{
 await loginAs(context,'ceo');await page.goto('/me?employee_id='+self);await expect(page.locator('.my-page .profile-summary')).toContainText('대표자');await expect(page.locator('.my-page .profile-summary')).not.toContainText('김테스트');await expect(page.locator('.my-page .summary-strip').getByRole('link',{name:'직원 서명 필요 0건'})).toBeVisible();await expect(page.locator('.my-page').getByRole('link',{name:'내 장비',exact:false})).toHaveAttribute('href','/assets/me');
 await loginAs(context,'admin');await page.goto('/me?employee_id='+self);await expect(page.getByText('연결된 직원 정보가 없습니다')).toBeVisible();await expect(page.locator('.my-page')).not.toContainText('김테스트');
 const serial='MY-PAGE-PEER-'+crypto.randomUUID();await context.request.post('http://localhost:54329/rest/v1/rpc/save_asset',{headers:{Authorization:'Bearer '+tokenFor('admin')},data:{p_id:crypto.randomUUID(),p_expected_version:0,p_values:{type:'MONITOR',manufacturer:'DXT',model:'Peer scoped device',serial_number:serial,status:'IN_USE',current_holder_id:peer}}});await page.goto('/admin/employees/'+peer+'?tab=assets');await expect(page.getByRole('region',{name:'직원 현재 장비'})).toContainText(serial);
});
