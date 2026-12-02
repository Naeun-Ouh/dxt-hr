/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** #67 정정: 월 Set 한 번 선택, 금액 입력/커서/숫자 Excel, 실제 투입과 선택 분리. 합성 계정만 사용. */
import {test,expect} from '@playwright/test';import {loginAs} from './fixtures';import {today} from '../../src/lib/expenses/validation';
const date=new Date(today()+'T00:00:00Z');date.setUTCMonth(date.getUTCMonth()-7,1);const month=date.toISOString().slice(0,7);
test('one Set selector, live grouping, numeric save/reload, malformed paste and clear project',async({page,context})=>{
 await loginAs(context,'employee');await page.goto(`/expenses?month=${month}`);
 await page.getByRole('button',{name:'+ 행 추가',exact:true}).click();
 await page.getByLabel('1행 사용일',{exact:true}).fill(month+'-02');await page.getByLabel('1행 사용처',{exact:true}).fill('SET TEST');await page.getByLabel('1행 사용내역',{exact:true}).fill('Set 공통 귀속 검증');await page.getByLabel('소급 청구 사유').fill('TEST 과거 월');
 const amount=page.getByLabel('1행 금액',{exact:true});await amount.fill('271818');await expect(amount).toHaveValue('271,818');
 await amount.evaluate((el:HTMLInputElement)=>el.setSelectionRange(4,4));await amount.press('Backspace');await expect(amount).toHaveValue('27,818');await amount.fill('271818');
 await page.getByLabel('프로젝트 관련 경비 (제출 Set)',{exact:true}).check();await expect(page.getByRole('button',{name:'일괄 저장',exact:true})).toBeDisabled();
 await page.getByLabel('프로젝트 검색',{exact:true}).fill('데이터');await page.getByLabel('Set 프로젝트',{exact:true}).selectOption({label:'데이터 플랫폼 · 본인 투입 우선'});
 await expect(page.getByRole('combobox',{name:/행 관련 프로젝트/})).toHaveCount(0);await expect(page.getByRole('combobox',{name:'Set 프로젝트',exact:true})).toHaveCount(1);
 await page.getByRole('button',{name:'일괄 저장',exact:true}).click();await expect(page.getByRole('status')).toContainText('저장 완료');await page.reload();await expect(amount).toHaveValue('271,818');await expect(page.getByLabel('프로젝트 관련 경비 (제출 Set)',{exact:true})).toBeChecked();
 await amount.focus();await amount.evaluate(el=>{const data=new DataTransfer();data.setData('text/plain','12,34');el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true}));});await expect(page.getByRole('alert').filter({hasText:'금액 붙여넣기'})).toBeVisible();await expect(amount).not.toHaveValue('0');await expect(page.getByRole('button',{name:'일괄 저장',exact:true})).toBeDisabled();
 await amount.fill('273218');await page.getByLabel('프로젝트 관련 경비 (제출 Set)',{exact:true}).uncheck();await page.getByRole('button',{name:'일괄 저장',exact:true}).click();await expect(page.getByRole('status')).toContainText('저장 완료');await page.reload();await expect(page.getByLabel('프로젝트 관련 경비 (제출 Set)',{exact:true})).not.toBeChecked();await expect(amount).toHaveValue('273,218');
});
