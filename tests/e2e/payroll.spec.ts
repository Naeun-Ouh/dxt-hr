/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 브라우저에서 합성 기록 저장·정정·암호화·권한 실패를 함께 확인한다. 실제 급여는 사용하지 않는다. */
import {test,expect} from '@playwright/test';import {loginAs,tokenFor} from './fixtures';
test('payroll separate grants, encrypted record, correction, export and role rejection',async({page,context,request})=>{
 await loginAs(context,'ceo');await page.goto('/admin/payroll?period=2026-10');await page.getByRole('button',{name:'기록 추가'}).click();
 await page.getByRole('combobox',{name:'직원',exact:true}).selectOption('10000000-0000-4000-8000-000000000001');await page.getByLabel('원본 식별번호',{exact:true}).fill('TEST-67');await page.getByLabel('기본급 (원, 미확정은 빈칸)').fill('2000000');await page.getByLabel('Hardship (원, 미확정은 빈칸)').fill('500000');await page.getByLabel('총액에 포함된 상여 (원, 미확정은 빈칸)').fill('500000');await page.getByLabel('총액 (원, 미확정은 빈칸)').fill('3000000');await page.getByLabel('근거 / 정정 사유').fill('합성 급여 확인');await page.getByLabel('확인한 원본 근거').fill('TEST 원본 행 1');await page.getByLabel('검토 상태').selectOption('VERIFIED');await page.getByRole('button',{name:'기록 저장'}).click();await expect(page.getByRole('dialog')).not.toBeVisible();
 const row=page.getByRole('row').filter({hasText:'TEST-67'});await expect(row).toContainText('3,000,000');await page.reload();await expect(row).toContainText('3,000,000');
 await row.getByRole('button',{name:'정정'}).click();await page.getByLabel('총액 (원, 미확정은 빈칸)').fill('3100000');await page.getByLabel('검토 상태').selectOption('VERIFIED');await page.getByRole('button',{name:'기록 저장'}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await expect(row).toContainText('3,100,000');
 await page.getByLabel('정정 전 이력 포함').check();await expect(page.getByRole('row').filter({hasText:'TEST-67'})).toHaveCount(2);await page.screenshot({path:'docs/screenshots/issue67-payroll.png',fullPage:true});
 const headers={Authorization:`Bearer ${tokenFor('ceo')}`};const response=await request.get('http://localhost:54329/rest/v1/payroll_record?select=id,encrypted_payload',{headers});const records=await response.json();expect(records).toHaveLength(2);expect(JSON.stringify(records)).not.toContain('3100000');
 const exportFile=await context.request.get('/api/payroll/export?period=2026-10');expect(exportFile.ok()).toBe(true);expect(exportFile.headers()['cache-control']).toBe('private, no-store');
 for(const role of ['employee','leader','admin','payrollAdmin','payrollReader','division','designated','it','expense','inactive']){await loginAs(context,role);const navigation=await page.goto('/admin/payroll');if(role==='inactive')await expect(page).toHaveURL(/\/login/);else expect(navigation?.status()).toBe(404);expect((await context.request.get('/api/payroll/export?period=2026-10',{maxRedirects:0})).status()).not.toBe(200);const raw=await request.get('http://localhost:54329/rest/v1/payroll_record?select=id',{headers:{Authorization:`Bearer ${tokenFor(role)}`}});expect(await raw.json()).toEqual([]);}
});
