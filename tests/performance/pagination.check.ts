/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 %PDF-1.4 synthetic performance receipt.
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
import ExcelJS from 'exceljs';
import {loginAs} from '../e2e/fixtures';
test('monthly admin pagination preserves filters and full-month summary',async({page,context},testInfo)=>{
 await loginAs(context,'admin');await page.goto('/admin/expenses?month=2026-10');
 const summary=await page.locator('.expense-summary').innerText();
 const firstNames=await page.locator('tbody tr td:first-child').allTextContents();
 expect(firstNames).toHaveLength(50);
 const pagination=page.getByRole('navigation',{name:'경비 직원 목록 페이지'});
 await expect(pagination.getByRole('link',{name:'다음',exact:true})).toHaveAttribute('href',/month=2026-10/);
 await pagination.getByRole('link',{name:'다음',exact:true}).click();
 await expect(page).toHaveURL(/page=2/);await expect(page).toHaveURL(/month=2026-10/);
 await expect(page.locator('.expense-summary')).toHaveText(summary,{useInnerText:true});
 const secondNames=await page.locator('tbody tr td:first-child').allTextContents();
 expect(secondNames.length).toBeGreaterThan(0);expect(secondNames.some(name=>firstNames.includes(name))).toBe(false);
 await expect(pagination.getByRole('link',{name:'이전',exact:true})).toBeVisible();
 await page.screenshot({path:testInfo.outputPath('admin-pagination.png'),fullPage:true});
});

for(const [name,role,path,heading] of [['home','employee','/','마이페이지'],['expense','employee','/expenses?month=2026-10','경비관리'],['approval','leader','/leave/approvals','휴가 승인'],['admin-expense','admin','/admin/expenses?month=2026-10','경비 관리'],['directory','ceo','/admin/employees','직원 관리']])test(`ready screen ${name}`,async({page,context},testInfo)=>{await loginAs(context,role);await page.goto(path);await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();await page.screenshot({path:testInfo.outputPath(`${name}.png`),fullPage:true});});


test('selected employee scopes draft KPIs, roster and empty export',async({page,context})=>{
 await loginAs(context,'admin');
 const employee='1f000000-0000-4000-8000-000000000001';
 await page.goto(`/admin/expenses?month=2026-10&employee=${employee}`);
 await expect(page.locator('.expense-summary > div').nth(0)).toContainText('0명');
 await expect(page.locator('.expense-summary > div').nth(1)).toContainText('1명');
 await expect(page.locator('.expense-summary > div').nth(2)).toContainText('₩12,000');
 await expect(page.locator('tbody tr')).toHaveCount(1);
 await expect(page.locator('tbody tr')).toContainText('성능검증 01');
 await expect(page.getByRole('navigation',{name:'경비 직원 목록 페이지'})).toHaveCount(0);
 const href=await page.getByRole('link',{name:'Excel 다운로드',exact:true}).getAttribute('href');
 expect(href).toBe(`/api/expenses/export?month=2026-10&employee=${employee}`);
 const response=await context.request.get(href!);expect(response.status()).toBe(200);
 const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(await response.body() as never);
 expect(workbook.getWorksheet('경비 내역')!.getCell('A1').value).toBe('제출된 경비가 없습니다.');
 await page.goto(`/admin/expenses?month=2026-10&employee=${employee}&status=SUBMITTED`);
 await expect(page.locator('tbody tr')).toHaveCount(0);
 await expect(page.locator('.expense-summary > div').nth(1)).toContainText('0명');
 await expect(page.locator('.expense-summary > div').nth(2)).toContainText('₩0');
});

test('selected submitted employee totals match scoped export without counting unrelated staff',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/expenses?month=2026-10');
 // The fixed October dataset becomes retroactive as the real server date advances.
 await page.getByLabel('소급 청구 사유 (2개월 이상 필수)').fill('합성 성능 검증용 소급 청구');
 await page.getByLabel('파일 선택 (여러 개)').setInputFiles({name:'synthetic-kpi.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 synthetic performance receipt')});
 await page.getByRole('button',{name:/^파일 업로드/}).click();await expect(page.getByRole('status')).toContainText('업로드 결과');
 await page.getByRole('button',{name:'경비 제출',exact:true}).click();await page.getByRole('button',{name:'확인 후 제출'}).click();
 await expect(page.getByRole('status')).toContainText('제출 완료');
 await loginAs(context,'admin');const employee='10000000-0000-4000-8000-000000000001';
 await page.goto(`/admin/expenses?month=2026-10&employee=${employee}`);
 await expect(page.locator('.expense-summary > div').nth(0)).toContainText('1명');
 await expect(page.locator('.expense-summary > div').nth(1)).toContainText('0명');
 await expect(page.locator('.expense-summary > div').nth(2)).toContainText('₩12,000');
 await expect(page.locator('tbody tr')).toHaveCount(1);await expect(page.locator('tbody tr')).toContainText('김테스트');
 const response=await context.request.get((await page.getByRole('link',{name:'Excel 다운로드',exact:true}).getAttribute('href'))!);
 expect(response.status()).toBe(200);expect(response.headers()['cache-control']).toBe('private, no-store');
 const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(await response.body() as never);
 const sheet=workbook.getWorksheet('경비 내역')!;expect(sheet.rowCount).toBe(2);
 const headers=new Map<string,number>();sheet.getRow(1).eachCell((cell,column)=>headers.set(String(cell.value),column));
 for(const [key,value] of Object.entries({'직원':'김테스트','사용월':'2026-10','금액':12000}))expect(sheet.getRow(2).getCell(headers.get(key)!).value).toBe(value);
 await page.goto(`/admin/expenses?month=2026-09&employee=${employee}`);
 await expect(page.locator('.expense-summary > div').nth(0)).toContainText('0명');
 await expect(page.locator('.expense-summary > div').nth(1)).toContainText('1명');
 await expect(page.locator('.expense-summary > div').nth(2)).toContainText('₩0');
});
