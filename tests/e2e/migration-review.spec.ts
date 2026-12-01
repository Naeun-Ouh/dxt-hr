/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 [].
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import {loginAs} from './fixtures';
test('private administrator reviews synthetic source and changes invalidate review',async({page,context})=>{
 await loginAs(context,'designated');await page.goto('/admin/migration-review');
 const source=Buffer.from(JSON.stringify([{key:'TEST-asset',sheet:'TEST Assets',row:2,employeeKey:'TEST-person',asset:{type:'NOTEBOOK',status:'IN_USE',manufacturer:'TEST',model:'TEST',serial_number:'TEST-UI-35'}}]));await page.getByLabel('원본 파일',{exact:false}).setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:source});
 await page.getByRole('button',{name:'이 원본을 검증 기준으로 지정'}).click();
 await page.getByRole('textbox',{name:'원본 직원 키',exact:true}).fill('TEST-person');await page.getByRole('combobox',{name:'연결할 직원'}).selectOption('10000000-0000-4000-8000-000000000001');await page.getByRole('button',{name:'직원 연결 추가'}).click();await page.getByRole('spinbutton',{name:'원본 행 수',exact:true}).fill('1');await page.getByRole('spinbutton',{name:'장비 수',exact:true}).fill('1');
 await page.getByRole('button',{name:'읽기 전용 검증'}).click();await expect(page.getByText('검토 가능',{exact:true})).toBeVisible();
 await page.getByRole('checkbox').check();const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'검토 결과 내보내기'}).click();const download=await downloadPromise;expect(download.suggestedFilename()).toBe('migration-review.json');const stream=await download.createReadStream();const chunks:Buffer[]=[];for await(const chunk of stream!)chunks.push(Buffer.from(chunk));const artifact=JSON.parse(Buffer.concat(chunks).toString());expect(artifact.applyAuthorized).toBe(false);expect(artifact.localReview).toBe('ACKNOWLEDGED');expect(artifact.records[0].provenance).toEqual({sheet:'TEST Assets',row:2});expect(JSON.stringify(artifact)).not.toContain('TEST-UI-35');
 await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'docs/screenshots/issue35-migration-review.png',fullPage:true});
 await expect(page.getByRole('region',{name:'행별 검증 결과'})).toContainText('TEST Assets');await expect(page.getByRole('region',{name:'검증 진단'})).toContainText('HISTORY_NOT_PROVIDED');await page.getByRole('searchbox',{name:'검증 행 검색'}).fill('absent');await expect(page.getByRole('region',{name:'행별 검증 결과'})).not.toContainText('TEST Assets');await page.getByRole('searchbox',{name:'검증 행 검색'}).fill('');
 await page.getByRole('spinbutton',{name:'원본 행 수',exact:true}).fill('2');await expect(page.getByRole('button',{name:'검토 결과 내보내기'})).toHaveCount(0);
 await page.getByRole('button',{name:'읽기 전용 검증'}).click();await expect(page.getByText('오류 해결 필요',{exact:true})).toBeVisible();await expect(page.getByRole('checkbox')).toBeDisabled();
 // A changed session cannot reuse the previously authorized page to execute preview.
 await loginAs(context,'employee');await page.getByRole('button',{name:'읽기 전용 검증'}).click();await expect(page.getByRole('alert').filter({hasText:'검증하지 못했습니다'})).toBeVisible();
});
test('preview endpoint rejects non-private roles, anonymous access, cross-origin and oversized bodies',async({context,page,baseURL})=>{
 const origin=baseURL!;for(const role of ['employee','leader','admin','expense','it']){await loginAs(context,role);expect((await context.request.post('/api/migration-review',{headers:{Origin:origin},data:{role:'CEO'}})).status()).toBe(404);expect((await page.goto('/admin/migration-review'))?.status()).toBe(404);}
 await context.clearCookies();expect((await context.request.post('/api/migration-review')).status()).toBe(404);
 await loginAs(context,'designated');expect((await context.request.post('/api/migration-review',{headers:{Origin:'https://evil.example'},data:'anything'})).status()).toBe(403);
 expect((await context.request.post('/api/migration-review',{headers:{Origin:origin},data:'x'.repeat(4*1024*1024+1)})).status()).toBe(400);
 const bytes=Buffer.from('[]'),mapping={version:'test',reviewedSourceSha256:createHash('sha256').update(bytes).digest('hex'),asOf:'2026-01-01',employees:{},expected:{records:0,assets:0,expenseAmount:0,historyPeriods:0},exclusions:[]};
 await loginAs(context,'ceo');const response=await context.request.post('/api/migration-review',{headers:{Origin:origin},multipart:{source:{name:'synthetic.json',mimeType:'application/json',buffer:bytes},mapping:JSON.stringify(mapping)}});expect(response.ok()).toBe(true);expect(response.headers()['cache-control']).toBe('private, no-store');expect((await response.json()).applySupported).toBe(false);
});
