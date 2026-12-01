/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import {loginAs,tokenFor} from './fixtures';
test('compact company holiday lifecycle, leave calculation and stale preview',async({page,context})=>{
 await loginAs(context,'admin');await page.goto('/admin/holidays');await page.getByLabel('달력 연도').selectOption('2026');await expect(page.getByRole('heading',{name:'근무 캘린더',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'회사 휴일 추가',exact:true}).click();await page.getByLabel('휴일 날짜').fill('2026-12-24');await page.getByLabel('휴일명',{exact:true}).fill('테스트 회사 휴일');await page.getByRole('button',{name:'저장',exact:true}).click();await expect(page.getByRole('status')).toHaveText('저장했습니다.');await page.getByRole('button',{name:'회사 휴일 추가 닫기'}).click();await expect(page.getByRole('row').filter({hasText:'테스트 회사 휴일'})).toBeVisible();await page.screenshot({path:'docs/screenshots/phase4b-holidays.png',fullPage:true});
 await loginAs(context,'employee');await page.goto('/leave/request');await page.getByLabel('시작일',{exact:true}).fill('2026-12-23');await page.getByLabel('종료일',{exact:true}).fill('2026-12-28');await expect(page.locator('output')).toHaveText('2일');await page.screenshot({path:'docs/screenshots/phase4b-holiday-request.png',fullPage:true});
 const mutation=await context.request.post('http://localhost:54329/rest/v1/rpc/save_company_holiday',{headers:{Authorization:'Bearer '+tokenFor('admin')},data:{p_id:crypto.randomUUID(),p_day:'2026-12-23',p_name:'추가 휴일',p_version:0,p_active:true}});expect(mutation.ok()).toBe(true);
 await page.getByRole('button',{name:'신청하기'}).click();await expect(page.locator('.form-error')).toContainText('새로고침');await page.reload();await page.getByLabel('시작일',{exact:true}).fill('2026-12-23');await page.getByLabel('종료일',{exact:true}).fill('2026-12-28');await expect(page.locator('output')).toHaveText('1일');
 await page.getByRole('button',{name:'신청하기'}).click();await expect(page.locator('.leave-detail')).toContainText('1.0일');
 await page.goto('/leave/request');await page.getByLabel('시작일',{exact:true}).fill('2028-01-04');await expect(page.locator('.form-error[role=alert]')).toContainText('확인되지 않았습니다');await expect(page.getByRole('button',{name:'신청하기'})).toBeDisabled();
 await loginAs(context,'admin');await page.goto('/admin/holidays');await page.getByLabel('달력 연도').selectOption('2026');await page.getByRole('button',{name:'테스트 회사 휴일 수정'}).click();await page.getByLabel('휴일명',{exact:true}).fill('수정 회사 휴일');await page.getByRole('button',{name:'저장',exact:true}).click();await expect(page.getByRole('status')).toHaveText('저장했습니다.');await page.getByRole('button',{name:'회사 휴일 수정 닫기'}).click();await page.getByRole('button',{name:'수정 회사 휴일 수정'}).click();await page.getByRole('button',{name:'회사 휴일 삭제'}).click();await expect(page.getByRole('status')).toHaveText('저장했습니다.');await page.getByRole('button',{name:'회사 휴일 수정 닫기'}).click();await expect(page.getByRole('button',{name:'수정 회사 휴일 수정'})).toHaveCount(0);
});
test('holiday admin URL and RPC deny ordinary roles and stale-session actions',async({page,context})=>{
 for(const role of ['employee','leader','expense','it','division']){await loginAs(context,role);expect((await page.goto('/admin/holidays'))!.status()).toBe(404);const result=await context.request.post('http://localhost:54329/rest/v1/rpc/save_company_holiday',{headers:{Authorization:'Bearer '+tokenFor(role)},data:{p_id:crypto.randomUUID(),p_day:'2026-12-01',p_name:'forged',p_version:0,p_active:true}});expect(result.ok()).toBe(false);}
 await loginAs(context,'admin');await page.goto('/admin/holidays');await page.getByLabel('달력 연도').selectOption('2026');await page.getByRole('button',{name:'회사 휴일 추가',exact:true}).click();await page.getByLabel('휴일 날짜').fill('2026-12-02');await page.getByLabel('휴일명',{exact:true}).fill('REPLAY-MUST-NOT-SAVE');await loginAs(context,'employee');let denied=false;
 await page.route('**/admin/holidays',async route=>{if(!route.request().headers()['next-action'])return route.continue();const response=await route.fetch();expect(await response.text()).toContain('NEXT_HTTP_ERROR_FALLBACK;404');denied=true;await route.fulfill({response});});await page.getByRole('button',{name:'저장',exact:true}).click();await expect.poll(()=>denied).toBe(true);
});
