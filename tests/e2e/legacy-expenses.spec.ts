/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import ExcelJS from 'exceljs';
import {loginAs,tokenFor} from './fixtures';
import type {Claim,Item} from '../../src/lib/expenses/types';

test('legacy expenses remain own read-only records with exact review export and no payment export',async({page,context})=>{
 await loginAs(context,'employee');
 const headers={Authorization:`Bearer ${tokenFor('employee')}`};
 const response=await context.request.get('http://localhost:54329/rest/v1/expense_claim?status=eq.LEGACY&select=id,usage_month,employee_id',{headers});expect(response.ok()).toBeTruthy();
 const claims=await response.json() as Claim[];expect(claims.length,'synthetic employee legacy seed required').toBeGreaterThan(0);const claim=claims[0],month=claim.usage_month.slice(0,7);
 const itemResponse=await context.request.get(`http://localhost:54329/rest/v1/expense_item?claim_id=eq.${claim.id}&select=id,merchant,legacy_source`,{headers});expect(itemResponse.ok()).toBeTruthy();const items=await itemResponse.json() as Item[];
 await page.goto(`/expenses?month=${month}`);await expect(page.getByRole('heading',{name:`${month} 과거 경비`})).toBeVisible();await expect(page.getByRole('button',{name:'일괄 저장',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'경비 제출',exact:true})).toHaveCount(0);await expect(page.getByText('읽기 전용 · 증빙 미확인 · 지급 미확인',{exact:true})).toBeVisible();
 const incomplete=items.find(i=>i.legacy_source?.date_precision==='MONTH');expect(incomplete).toBeTruthy();await expect(page.locator('tbody')).toContainText('월 단위');
 const review=await context.request.get(`/api/expenses/export?claim=${claim.id}&source=LEGACY_IMPORT`);expect(review.ok()).toBeTruthy();expect(review.headers()['cache-control']).toBe('private, no-store');const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(new Uint8Array(await review.body()).buffer);expect(workbook.worksheets.map(s=>s.name)).toEqual(['이관 검토용 (지급 아님)','차량 산출 근거']);const sheet=workbook.worksheets[0];expect(sheet.rowCount).toBe(items.length+1);const keys=sheet.getRow(1).values as string[],rawColumn=keys.indexOf('원본 금액(정확값)');expect(sheet.getRows(2,items.length)!.map(r=>r.getCell(rawColumn).value).sort()).toEqual(items.map(i=>i.legacy_source!.original_amount).sort());
 await expect(page.getByText('0원 근거 · 지급 집계 제외',{exact:true})).toBeVisible();
 await expect(page.locator('tbody')).toContainText('1234.500000000000000001');
 const zeroColumn=keys.indexOf('0원 근거');expect(sheet.getRows(2,items.length)!.some(r=>r.getCell(zeroColumn).value==='지급 집계 제외')).toBeTruthy();
 await page.screenshot({path:'docs/screenshots/legacy-expense-own.png',fullPage:true});
 await loginAs(context,'leader');const denied=await context.request.get(`/api/expenses/export?claim=${claim.id}&source=LEGACY_IMPORT`);expect(denied.ok()).toBeFalsy();await page.goto(`/expenses/${claim.id}`);await expect(page.getByRole('heading',{name:`${month} 과거 경비`})).toHaveCount(0);
 await loginAs(context,'expense');await page.goto(`/admin/expenses?month=${month}&source=LEGACY_IMPORT&review=REVIEW`);await expect(page.getByRole('combobox',{name:'등록 경로',exact:true})).toHaveValue('LEGACY_IMPORT');await expect(page.locator('.expense-list-table')).toContainText('읽기 전용 · 지급 미확인');await page.screenshot({path:'docs/screenshots/legacy-expense-admin.png',fullPage:true});
 const payment=await context.request.get(`/api/expenses/export?month=${month}&employee=${claim.employee_id}`);expect(payment.ok()).toBeTruthy();const paymentBook=new ExcelJS.Workbook();await paymentBook.xlsx.load(new Uint8Array(await payment.body()).buffer);expect(paymentBook.getWorksheet('경비 내역')!.rowCount).toBe(1);expect(paymentBook.getWorksheet('경비 내역')!.getCell('A1').value).toBe('제출된 경비가 없습니다.');for(const item of items)expect(JSON.stringify(paymentBook.model)).not.toContain(item.merchant);
 const detail=await context.request.get(`/api/expenses/export?claim=${claim.id}&admin=1&source=LEGACY_IMPORT`);expect(detail.ok()).toBeTruthy();
 const allLegacy=await(await context.request.get('http://localhost:54329/rest/v1/expense_claim?status=eq.LEGACY&select=id,employee_id',{headers:{Authorization:`Bearer ${tokenFor('expense')}`}})).json() as Claim[];const other=allLegacy.find(c=>c.employee_id!==claim.employee_id);expect(other,'second synthetic colleague legacy claim required').toBeTruthy();
 await loginAs(context,'employee');const crossUserExport=await context.request.get(`/api/expenses/export?claim=${other!.id}&source=LEGACY_IMPORT`);expect(crossUserExport.ok()).toBeFalsy();const forgedAdmin=await context.request.get(`/api/expenses/export?claim=${other!.id}&admin=1&source=LEGACY_IMPORT`);expect(forgedAdmin.ok()).toBeFalsy();await page.goto(`/expenses/${other!.id}`);await expect(page.getByRole('heading',{name:/과거 경비/})).toHaveCount(0);

});
