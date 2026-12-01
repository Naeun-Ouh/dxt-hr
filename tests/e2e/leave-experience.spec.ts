/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import {loginAs,tokenFor} from './fixtures';
test('leave experience distinguishes pending balance and explains holiday and cross-year deductions',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/leave');
 await expect(page.locator('.leave-summary')).toContainText('대기 고려 예상');await expect(page.locator('.leave-summary')).toContainText('당해연차 부여·양수 정정');
 await expect(page.locator('.leave-summary')).toContainText('사용기간 미확정 잔액');
 await page.goto('/leave/request');await page.getByLabel('시작일',{exact:true}).fill('2026-12-24');await page.getByLabel('종료일',{exact:true}).fill('2026-12-28');
 const preview=page.getByRole('region',{name:'휴가 차감 미리보기'});
 await expect(preview).toContainText('근무일 2일');await expect(preview).toContainText('토·일 제외 2일');await expect(preview).toContainText('평일 공휴일/회사 휴일 제외 1일');
 await expect(preview.getByRole('table')).toContainText('승인 후 예상');
 await page.getByLabel('시작일',{exact:true}).fill('2026-12-31');await page.getByLabel('종료일',{exact:true}).fill('2027-01-04');
 await expect(page.getByLabel('예상 차감일수')).toHaveText('연도별 분리 신청 필요');await expect(page.getByText('선택한 날짜에 사용 가능한 확인된 휴가:',{exact:false})).toHaveCount(0);await expect(preview).toContainText('연도별로 나누어 신청');await expect(preview).toContainText('2026-12-31 – 2026-12-31 · 차감 1일');await expect(preview).toContainText('2027-01-04 – 2027-01-04 · 차감 1일');await expect(page.getByRole('button',{name:'신청하기'})).toBeDisabled();
 await page.screenshot({path:'docs/screenshots/leave-experience-request.png',fullPage:true});
 const denied=await context.request.post('http://localhost:54329/rest/v1/rpc/leave_sources',{headers:{Authorization:'Bearer '+tokenFor('employee')},data:{p_employee:'10000000-0000-4000-8000-000000000002',p_year:2026}});expect(denied.ok()).toBe(false);
 await loginAs(context,'admin');await page.goto('/admin/leave');await page.getByText('사용촉진 대상 · 일정 수동 검토 안내',{exact:true}).click();await expect(page.getByText('현재 화면은 개별 기한 계산·통지 발송·도달 증빙 저장·법적 완료 판정을 지원하지 않습니다.',{exact:false})).toBeVisible();
 await loginAs(context,'leader');await page.goto('/admin/leave');await expect(page.getByRole('heading',{name:'휴가 관리',exact:true})).toHaveCount(0);
});
