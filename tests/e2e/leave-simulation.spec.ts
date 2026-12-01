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
const criteria={asOf:'2027-01-01',year:2027,policyReference:'',rounding:'UNKNOWN',evidence:[]};
test('annual simulation preserves ledger, distinguishes unknowns and exports only current reviewed inputs',async({page,context,baseURL})=>{
 await loginAs(context,'admin');
 const raw=()=>context.request.get('http://localhost:54329/rest/v1/leave_ledger?select=id,employee_id,year,amount_delta&order=id.asc',{headers:{Authorization:`Bearer ${tokenFor('admin')}`}}).then(r=>r.json());const before=await raw();const employees=await context.request.get('http://localhost:54329/rest/v1/employee?select=id',{headers:{Authorization:`Bearer ${tokenFor('admin')}`}}).then(r=>r.json());
 await page.goto('/admin/leave/simulation');await page.getByRole('button',{name:'시뮬레이션 실행',exact:true}).click();await expect(page.getByRole('region',{name:'연차 시뮬레이션 결과'})).toBeVisible();await expect(page.getByRole('region',{name:'연차 시뮬레이션 결과'}).getByRole('cell',{name:'미확정',exact:true}).first()).toBeVisible();
 await page.screenshot({path:'docs/screenshots/leave-simulation-2027.png',fullPage:true});
 const response=await context.request.post('/api/leave-simulation',{headers:{Origin:baseURL!},data:criteria});expect(response.ok()).toBe(true);expect(response.headers()['cache-control']).toContain('no-store');const data=await response.json();expect(data.report.applyAuthorized).toBe(false);expect(data.report.rows.length).toBe(employees.length);expect(data.report.rows.every((r:{candidate:null;blockers:string[]})=>r.candidate===null&&r.blockers.length>0)).toBe(true);
 const mismatch=await context.request.post('/api/leave-simulation?format=xlsx',{headers:{Origin:baseURL!,'X-Preview-Sha256':'0'.repeat(64)},data:criteria});expect(mismatch.status()).toBe(409);
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Excel 내보내기'}).click();expect((await download).suggestedFilename()).toContain('dry-run.xlsx');
 await page.getByLabel('미확정 항목과 원본 대사 결과를 검토했습니다.',{exact:false}).check();await expect(page.getByText('검토 표시만 완료했습니다.',{exact:false})).toBeVisible();
 await page.getByLabel('검증 기준일').fill('2027-02-01');await expect(page.getByRole('region',{name:'연차 시뮬레이션 결과'})).toHaveCount(0);await expect(page.getByRole('button',{name:'Excel 내보내기'})).toBeDisabled();
 await page.getByRole('button',{name:'시뮬레이션 실행',exact:true}).click();await expect(page.getByRole('region',{name:'연차 시뮬레이션 결과'})).toBeVisible();
 await page.getByRole('button',{name:'근거 상세'}).first().click();await expect(page.getByRole('dialog')).toContainText('원장에 저장되지 않습니다');await page.screenshot({path:'docs/screenshots/leave-simulation-evidence.png',fullPage:true});await page.keyboard.press('Escape');
 expect(await raw()).toEqual(before);
 await loginAs(context,'employee');await page.getByRole('button',{name:'시뮬레이션 실행',exact:true}).click();await expect(page.getByRole('alert').filter({hasText:'접근할 수 없습니다'})).toBeVisible();
});
test('simulation denies employee/team/specialist/anonymous access and forged export or identities',async({page,context,baseURL})=>{
 for(const role of ['employee','leader','expense','it','division','combined']){await loginAs(context,role);expect((await page.goto('/admin/leave/simulation'))?.status()).toBe(404);for(const url of ['/api/leave-simulation','/api/leave-simulation?format=xlsx']){const r=await context.request.post(url,{headers:{Origin:baseURL!},data:{...criteria,employee_id:'forged',role:'CEO'}});expect(r.status()).toBe(404);expect(r.headers()['cache-control']).toContain('no-store');}}
 await context.clearCookies();expect((await context.request.post('/api/leave-simulation',{headers:{Origin:baseURL!},data:criteria})).status()).toBe(404);
 await loginAs(context,'admin');expect((await context.request.post('/api/leave-simulation',{headers:{Origin:'https://other.example'},data:criteria})).status()).toBe(403);
 expect((await context.request.post('/api/leave-simulation',{headers:{Origin:baseURL!},data:{...criteria,employee_id:'forged'}})).status()).toBe(400);
});
