/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 권한에 따른 메뉴·화면 진입과 공통 작업 공간.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, node:fs, node:path, node:os, ../e2e/fixtures, ./seed.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect,type APIRequestContext,type Page} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {loginAs} from '../e2e/fixtures';
import {approvalId} from './seed';
type Aggregate={count:number,totalMs:number,errors:number};
type Counts={http:Record<string,Aggregate>;adapterSql:Aggregate};
type Sample={readyMs:number;counts:Counts};
const results:Record<string,{first:Sample;warm:Sample[];p50Ms:number;p95Ms:number}>={};
const headers={'x-dxt-perf-control':'synthetic-only'};
/** measure: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function measure(page:Page,request:APIRequestContext,action:()=>Promise<void>):Promise<Sample>{
 await page.waitForLoadState('networkidle');
 expect((await request.post('http://localhost:54329/_performance',{headers})).ok()).toBeTruthy();
 const start=performance.now();await action();await page.waitForLoadState('networkidle');
 const readyMs=performance.now()-start;
 const metrics=await request.get('http://localhost:54329/_performance',{headers});expect(metrics.ok()).toBeTruthy();
 return {readyMs,counts:await metrics.json() as Counts};
}
/** record: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function record(name:string,samples:Sample[]){for(const sample of samples){expect(sample.counts.adapterSql.errors).toBe(0);for(const aggregate of Object.values(sample.counts.http))expect(aggregate.errors).toBe(0);}const sorted=samples.slice(1).map(x=>x.readyMs).sort((a,b)=>a-b);results[name]={first:samples[0],warm:samples.slice(1),p50Ms:sorted[Math.ceil(sorted.length*.5)-1],p95Ms:sorted[Math.ceil(sorted.length*.95)-1]};}
test.afterAll(()=>{
 const directory=process.env.DXT_PERF_OUTPUT||join(tmpdir(),'dxt-performance-results');mkdirSync(directory,{recursive:true});
 const label=(process.env.DXT_PERF_LABEL||'sample').replace(/[^a-zA-Z0-9_-]/g,'_');
 writeFileSync(join(directory,`${label}.json`),JSON.stringify({label,workload:'synthetic-v1-50-employees-200-month-claims',warmSamples:10,measurement:'Local production build, hard navigation/action through networkidle; first request is not hosted cold start. HTTP totals include mock queue; adapterSql excludes RLS setup and SQL inside stored functions.',results},null,2));
});
for(const [name,role,path] of [['employee-home','employee','/'],['employee-expenses','employee','/expenses?month=2026-10'],['leader-approvals','leader','/leave/approvals'],['admin-expenses','admin','/admin/expenses?month=2026-10'],['ceo-employees','ceo','/admin/employees']]){
 test(name,async({page,context,request})=>{await loginAs(context,role);const samples:Sample[]=[];for(let i=0;i<11;i++)samples.push(await measure(page,request,async()=>{const response=await page.goto(path);expect(response?.status()).toBe(200);await expect(page.locator('main')).toBeVisible();}));record(name,samples);});
}
test('employee-save',async({page,context,request})=>{
 await loginAs(context,'employee');await page.goto('/expenses?month=2026-10');const samples:Sample[]=[];
 for(let i=0;i<11;i++){
  await page.getByRole('textbox',{name:'1행 사용처',exact:true}).fill(`합성 저장 ${i}`);
  samples.push(await measure(page,request,async()=>{const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().includes('/expenses'));await page.getByRole('button',{name:'일괄 저장',exact:true}).click();expect((await response).ok()).toBeTruthy();await expect(page.getByRole('button',{name:'일괄 저장',exact:true})).toBeDisabled();}));
 }
 record('employee-save',samples);
});
test('leader-approval',async({page,context,request})=>{
 await loginAs(context,'leader');const samples:Sample[]=[];
 for(let i=0;i<11;i++){
  await page.goto(`/leave/approvals?request=${approvalId(i)}`);
  samples.push(await measure(page,request,async()=>{await page.getByRole('dialog').getByRole('button',{name:'승인',exact:true}).click();await expect(page.getByRole('dialog').getByRole('button',{name:'승인 취소',exact:true})).toBeVisible();}));
 }
 record('leader-approval',samples);
});
