/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 브라우저에서 합성 기록 저장·정정·암호화·권한 실패를 함께 확인한다. 실제 급여는 사용하지 않는다. */
import {test,expect} from '@playwright/test';import {loginAs,tokenFor} from './fixtures';
test('payroll separate grants, encrypted record, correction, export and role rejection',async({page,context,request})=>{
 await loginAs(context,'payrollAdmin');await page.goto('/admin/payroll?period=2026-10');await page.getByRole('button',{name:'기록 추가'}).click();
 await page.getByRole('combobox',{name:'직원',exact:true}).selectOption('10000000-0000-4000-8000-000000000001');await page.getByLabel('원본 식별번호',{exact:true}).fill('TEST-67');await page.getByLabel('총액 (원, 미확정은 빈칸)').fill('3000000');await page.getByLabel('근거 / 정정 사유').fill('합성 급여 확인');await page.getByLabel('확인한 원본 근거').fill('TEST 원본 행 1');await page.getByLabel('검토 상태').selectOption('VERIFIED');await page.getByRole('button',{name:'기록 저장'}).click();await expect(page.getByRole('dialog')).not.toBeVisible();
 const row=page.getByRole('row').filter({hasText:'TEST-67'});await expect(row).toContainText('3,000,000');await page.reload();await expect(row).toContainText('3,000,000');
 await row.getByRole('button',{name:'정정'}).click();await page.getByLabel('총액 (원, 미확정은 빈칸)').fill('3100000');await page.getByLabel('검토 상태').selectOption('VERIFIED');await page.getByRole('button',{name:'기록 저장'}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await expect(row).toContainText('3,100,000');
 await page.getByLabel('정정 전 이력 포함').check();await expect(page.getByRole('row').filter({hasText:'TEST-67'})).toHaveCount(2);await page.screenshot({path:'docs/screenshots/issue67-payroll.png',fullPage:true});
 const headers={Authorization:`Bearer ${tokenFor('payrollAdmin')}`};const response=await request.get('http://localhost:54329/rest/v1/payroll_record?select=id,encrypted_payload',{headers});const records=await response.json();expect(records).toHaveLength(2);expect(JSON.stringify(records)).not.toContain('3100000');
 const exportFile=await context.request.get('/api/payroll/export?period=2026-10');expect(exportFile.ok()).toBe(true);expect(exportFile.headers()['cache-control']).toBe('private, no-store');
 await loginAs(context,'payrollReader');await page.goto('/admin/payroll?period=2026-10');await expect(page.getByRole('button',{name:'기록 추가'})).toHaveCount(0);
 for(const role of ['employee','leader','admin','ceo','designated','it','expense','inactive']){await loginAs(context,role);const navigation=await page.goto('/admin/payroll');if(role==='inactive')await expect(page).toHaveURL(/\/login/);else expect(navigation?.status()).toBe(404);expect((await context.request.get('/api/payroll/export?period=2026-10',{maxRedirects:0})).status()).not.toBe(200);const raw=await request.get('http://localhost:54329/rest/v1/payroll_record?select=id',{headers:{Authorization:`Bearer ${tokenFor(role)}`}});expect(await raw.json()).toEqual([]);}
});
