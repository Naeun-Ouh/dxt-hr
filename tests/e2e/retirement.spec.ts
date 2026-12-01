/** 퇴사 직원의 로그인 복구 없이 관리자가 기존 증명서 흐름으로 요청·검토한다. */
import {test,expect} from '@playwright/test';import {loginAs} from './fixtures';
test('retirement request uses existing certificate queue and cannot be requested by employees',async({page,context})=>{
 await loginAs(context,'admin');await page.goto('/admin/certificates');await page.getByRole('button',{name:'퇴직증명서 요청 등록'}).click();await page.getByRole('combobox',{name:'퇴사 직원',exact:true}).selectOption('10000000-0000-4000-8000-000000000067');await page.getByLabel('제출처 / 용도',{exact:true}).fill('Issue67 TEST 퇴직 제출');await page.getByRole('button',{name:'요청하기'}).click();await expect(page.getByRole('dialog')).not.toBeVisible();const row=page.getByRole('row').filter({hasText:'Issue67 TEST 퇴직 제출'});await expect(row).toContainText('[퇴직]');await row.getByRole('button',{name:'검토'}).click();await page.screenshot({path:'docs/screenshots/issue67-retirement.png',fullPage:true});
 await loginAs(context,'employee');await page.goto('/certificates/me');await expect(page.getByRole('button',{name:'퇴직증명서 요청 등록'})).toHaveCount(0);await expect(page.getByText('Issue67 TEST 퇴직 제출')).toHaveCount(0);
});
