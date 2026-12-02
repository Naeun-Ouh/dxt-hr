/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 확정 PO 요구사항 화면 검증. 가상 직원/금액만 사용하며 운영 계정·Import·배포는 수행하지 않는다.
 * 입력: 직원 목록 Select·신규 계약 VAT·직접 입력 경력. 출력: 저장/재조회와 잘못된 기간 거부.
 * 변경 시 서버/RLS 집중 테스트와 함께 확인한다. 스크린샷은 Git 밖 리뷰 폴더에서 별도 보관한다. */
import {test,expect} from '@playwright/test';import {loginAs} from './fixtures';
test('employee placement Select saves without account-role changes and new contract VAT must be confirmed',async({page,context})=>{
 await loginAs(context,'ceo');await page.goto('/admin/employees');const person=page.getByRole('row').filter({has:page.getByRole('combobox',{name:'김테스트 직책',exact:true})});
 const select=page.getByRole('combobox',{name:'김테스트 직책',exact:true});await expect(select).toBeVisible();await select.selectOption('매니저');await person.getByRole('button',{name:'소속·직책 저장'}).click();await expect(person.getByRole('button',{name:'소속·직책 저장'})).toBeEnabled();await page.reload();await expect(select).toHaveValue('매니저');
 await page.goto('/admin/projects/30000000-0000-4000-8000-000000000002');await page.getByRole('button',{name:'+ 계약 추가'}).click();await page.getByLabel(/계약 \d+ 계약명/).last().fill('TEST 원화 계약');await page.getByLabel(/계약 \d+ 금액/).last().fill('1000000');await page.getByRole('button',{name:/일괄 저장/}).click();await expect(page.getByRole('status')).toContainText('VAT');
 await page.getByLabel(/계약 \d+ VAT 확인/).last().check();await page.getByLabel(/계약 \d+ VAT 포함/).last().check();await page.getByRole('button',{name:/일괄 저장/}).click();await expect(page.getByRole('button',{name:'일괄 저장',exact:true})).toBeDisabled();await page.reload();await expect(page.getByLabel(/계약 \d+ 금액/).last()).toHaveValue('1,000,000');await expect(page.getByLabel(/계약 \d+ VAT$/).last()).toHaveValue('INCLUDED');
});
test('repeating employee-authored profile rejects reversed months and retains structured entries after reload',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/career');await page.getByRole('button',{name:'+ 이전 회사 추가',exact:true}).click();const row=page.getByLabel(/이전 회사 \d+ 회사명/).last();await row.fill('TEST 직접 작성 회사');await page.getByLabel(/이전 회사 \d+ 시작월/).last().fill('2020-05');await page.getByLabel(/이전 회사 \d+ 종료월/).last().fill('2020-04');await page.getByRole('button',{name:'프로필 저장',exact:true}).click();await expect(page.locator('main').getByRole('alert')).toBeVisible();
 await page.getByLabel(/이전 회사 \d+ 종료월/).last().fill('2020-06');await page.getByRole('button',{name:'프로필 저장',exact:true}).click();await expect(page.locator('main').getByRole('alert')).toHaveCount(0);await page.reload();await expect(page.getByLabel(/이전 회사 \d+ 회사명/).last()).toHaveValue('TEST 직접 작성 회사');await expect(page.getByLabel(/이전 회사 \d+ 종료월/).last()).toHaveValue('2020-06');await expect(page.locator('main')).not.toContainText('[object Object]');await expect(page.locator('main')).not.toContainText('PPTX');
});
