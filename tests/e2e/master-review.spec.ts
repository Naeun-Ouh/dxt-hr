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
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import {loginAs,tokenFor} from './fixtures';
const project='30000000-0000-4000-8000-000000000002';
test('CEO persists contract periods and controls researcher catalog without changing history',async({page,context})=>{
 await loginAs(context,'ceo');await page.goto(`/admin/projects/${project}`);await page.getByRole('button',{name:'+ 계약 추가',exact:true}).click();
 await page.getByLabel(/계약 \d+ 계약명/).last().fill('합성 기간 검토');await page.getByLabel(/계약 \d+ 시작일/).last().fill('2026-01-01');await page.getByLabel(/계약 \d+ 종료일/).last().fill('2026-12-31');await page.getByRole('button',{name:/일괄 저장/}).click();await expect(page.getByRole('button',{name:'일괄 저장',exact:true})).toBeDisabled();await page.reload();await expect(page.getByLabel(/계약 \d+ 종료일/).last()).toHaveValue('2026-12-31');await expect(page.getByLabel(/계약 \d+ 금액/).last()).toHaveValue('');
 await page.getByRole('button',{name:'직원 선택 목록에서 숨김',exact:true}).click();await expect(page.getByRole('button',{name:'직원 선택 목록에 공개',exact:true})).toBeVisible();await page.screenshot({path:'docs/screenshots/master-review-commercial.png',fullPage:true});
 await page.getByRole('button',{name:'직원 선택 목록에 공개',exact:true}).click();await expect(page.getByRole('button',{name:'직원 선택 목록에서 숨김',exact:true})).toBeVisible();
});
test('organization responsibility is editable without automatic account permissions',async({page,context})=>{
 await loginAs(context,'ceo');await page.goto('/organization');await page.getByLabel('조직명').fill('합성 책임조직');await page.getByLabel('조직 책임자',{exact:true}).selectOption('10000000-0000-4000-8000-000000000001');await page.getByLabel('책임자 적용 시작일').fill('2026-11-30');await page.getByRole('button',{name:'조직 저장'}).click();await expect(page.getByRole('status')).toHaveText('조직이 저장되었습니다.');
 await page.locator('.organization-tree li').filter({has:page.getByText('합성 책임조직',{exact:true})}).getByRole('link',{name:'수정',exact:true}).click();await expect(page.getByLabel('조직 책임자',{exact:true})).toHaveValue('10000000-0000-4000-8000-000000000001');await expect(page.getByLabel('책임자 적용 시작일')).toHaveValue('2026-11-30');await page.screenshot({path:'docs/screenshots/master-review-organization.png',fullPage:true});
 await loginAs(context,'employee');await page.goto('/organization');await expect(page.getByLabel('조직 책임자',{exact:true})).toHaveCount(0);
});
test('CEO reviews legacy mapping; employee and support cannot invoke correction or see controls',async({page,context})=>{
 const headers={Authorization:'Bearer '+tokenFor('ceo')};await loginAs(context,'ceo');
 const claims=await(await context.request.get('http://localhost:54329/rest/v1/expense_claim?status=eq.LEGACY&select=id',{headers})).json();expect(claims.length).toBeGreaterThan(0);const claim=claims[0];
 await page.goto(`/admin/expenses/${claim.id}`);await page.getByText('원본 및 검토 내역',{exact:true}).first().click();const row=page.locator('tbody tr').first();await row.getByLabel('과거 경비 프로젝트').selectOption(project);await row.getByLabel('프로젝트 연결 근거').fill('합성 원본 검토 승인');await row.getByRole('checkbox').check();await row.getByRole('button',{name:'프로젝트 연결·정정 저장'}).click();await expect(row).toContainText('연결·정정 이력을 저장했습니다.');await page.reload();await page.getByText('원본 및 검토 내역',{exact:true}).first().click();await expect(row.getByLabel('과거 경비 프로젝트')).toHaveValue(project);await expect(row).toContainText('합성 원본 검토 승인');await page.screenshot({path:'docs/screenshots/master-review-legacy.png',fullPage:true});
 const items=await(await context.request.get(`http://localhost:54329/rest/v1/expense_item?claim_id=eq.${claim.id}&select=id`,{headers})).json();
 for(const user of ['employee','leader','admin','expense']){const denied=await context.request.post('http://localhost:54329/rest/v1/rpc/review_legacy_expense_project',{headers:{Authorization:'Bearer '+tokenFor(user)},data:{p_item:items[0].id,p_project:project,p_expected:null,p_reason:'forged'}});expect(denied.ok()).toBeFalsy();}
 await loginAs(context,'expense');await page.goto(`/admin/expenses/${claim.id}`);await expect(page.getByRole('button',{name:'프로젝트 연결·정정 저장'})).toHaveCount(0);
});
