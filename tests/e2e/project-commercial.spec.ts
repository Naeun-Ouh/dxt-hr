/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 fake.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import {PDFDocument} from 'pdf-lib';
import {loginAs,tokenFor} from './fixtures';
const project='30000000-0000-4000-8000-000000000001';
test('CEO commercial grid pastes exact inputs, previews Excel, stores versioned private documents and archives without deletion',async({page,context})=>{
 await loginAs(context,'ceo');await page.goto(`/admin/projects/${project}`);
 await page.getByRole('button',{name:'+ 계약 추가',exact:true}).click();
 const title=page.getByLabel(/계약 \d+ 계약명/).last();
 await title.evaluate((el)=>{const dt=new DataTransfer();dt.setData('text/plain','합성 CEO 계약\t2026-11-30\t123456.78\tKRW\tEXCLUDED\tVERIFIED\t합성 계약 확인');el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));});
 await expect(title).toHaveValue('합성 CEO 계약');await expect(page.getByLabel(/계약 \d+ 금액/).last()).toHaveValue('123,456.78');
 await page.getByRole('button',{name:'+ 월별 행 추가'}).click();await page.getByLabel(/월별 \d+ 귀속월/).last().fill('2026-06');await page.getByLabel(/월별 \d+ M\/M/).last().fill('0.25');await page.getByRole('button',{name:/일괄 저장/}).click();
 await expect(page.getByRole('button',{name:'일괄 저장',exact:true})).toBeDisabled();await page.reload();await expect(page.getByLabel(/계약 \d+ 금액/).last()).toHaveValue('123,456.78');await expect(page.getByLabel(/월별 \d+ M\/M/).last()).toHaveValue('0.25');
 const template=await context.request.get(`/api/projects/${project}/excel?template=1`);expect(template.status()).toBe(200);expect(template.headers()['cache-control']).toBe('private, no-store');
 const exported=await context.request.get(`/api/projects/${project}/excel`);expect(exported.status()).toBe(200);
 await page.getByLabel('프로젝트 Excel 가져오기',{exact:true}).setInputFiles({name:'synthetic.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:await exported.body()});
 await expect(page.getByRole('dialog',{name:'Excel 가져오기 미리보기'})).toBeVisible();await expect(page.getByRole('dialog')).toContainText('123,456.78');await page.getByRole('button',{name:'작업표에 적용'}).click();
 if(await page.getByRole('button',{name:/일괄 저장/}).isEnabled()){await page.getByRole('button',{name:/일괄 저장/}).click();await expect(page.getByRole('button',{name:'일괄 저장',exact:true})).toBeDisabled();}
 const pdf=await PDFDocument.create();pdf.addPage();const bytes=Buffer.from(await pdf.save());
 for(const name of ['synthetic-contract-v1.pdf','synthetic-contract-v2.pdf']){await page.getByLabel(/계약 \d+ 문서 추가/).last().setInputFiles({name,mimeType:'application/pdf',buffer:bytes});await expect(page.getByRole('link',{name:new RegExp(name.replaceAll('.','\\.'))})).toBeVisible();}
 const download=await context.request.get(await page.getByRole('link',{name:/synthetic-contract-v1/}).getAttribute('href')||'');expect(download.status()).toBe(200);expect(download.headers()['cache-control']).toBe('private, no-store');expect(await download.body()).toEqual(bytes);
 await page.screenshot({path:'docs/screenshots/issue63-project-commercial.png',fullPage:true});
 const privatePath=await page.getByRole('link',{name:/synthetic-contract-v1/}).getAttribute('href');
 await page.getByRole('button',{name:'프로젝트 보관',exact:true}).click();await expect(page.getByText('보관된 프로젝트',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'+ 계약 추가'})).toHaveCount(0);await expect(page.getByRole('link',{name:/synthetic-contract-v1/})).toBeVisible();
 await page.getByRole('button',{name:'보관 해제',exact:true}).click();await expect(page.getByRole('button',{name:'+ 계약 추가'})).toBeVisible();
 await page.goto('/admin/projects?year=2026');await expect(page.getByRole('heading',{name:'2026년 계약 현황'})).toBeVisible();await expect(page.getByRole('cell',{name:'123,456.78',exact:true})).toBeVisible();await page.screenshot({path:'docs/screenshots/issue63-project-summary.png',fullPage:true});
 const docId=privatePath!.split('/').at(-1);const record=await context.request.get(`http://localhost:54329/rest/v1/project_contract_document?select=storage_path&id=eq.${docId}`,{headers:{Authorization:'Bearer '+tokenFor('ceo')}});const [doc]=await record.json();
 for(const user of ['ceo','admin','employee']){const headers={Authorization:'Bearer '+tokenFor(user)};expect((await context.request.post('http://localhost:54329/rest/v1/rpc/finish_project_document',{headers,data:{p_id:docId,p_sha256:'a'.repeat(64),p_size:bytes.length,p_mime:'application/pdf'}})).ok()).toBeFalsy();}

 await loginAs(context,'admin');expect((await context.request.get(privatePath!)).status()).toBe(404);for(const user of ['employee','admin','leader'])expect((await context.request.get('http://localhost:54329/storage/v1/object/authenticated/project-contract-documents/'+doc.storage_path,{headers:{Authorization:'Bearer '+tokenFor(user)}})).status()).toBe(403);
});
test('all nonCEO roles denied commercial export, import preview, document download and session-switched save',async({page,context})=>{
 for(const user of ['employee','leader','admin','designated','careerAdmin','expense','it','division']){await loginAs(context,user);const headers={Authorization:'Bearer '+tokenFor(user)};for(const table of ['project','project_assignment','project_contract','assignment_month','project_contract_document']){const raw=await context.request.get(`http://localhost:54329/rest/v1/${table}?select=id`,{headers});expect(raw.ok()).toBeTruthy();expect(await raw.json()).toEqual([]);}expect((await context.request.post('http://localhost:54329/rest/v1/rpc/save_project_commercial',{headers,data:{p_project:project,p_contracts:[],p_months:[]}})).ok()).toBeFalsy();expect((await context.request.get(`/api/projects/${project}/excel`)).status()).toBe(404);expect((await context.request.post(`/api/projects/${project}/excel`,{multipart:{file:{name:'fake.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from('fake')}}})).status()).toBe(404);expect((await context.request.get(`/api/projects/documents/${project}`)).status()).toBe(404);}
 await loginAs(context,'ceo');await page.goto(`/admin/projects/${project}`);await page.getByRole('button',{name:'+ 계약 추가'}).click();await page.getByLabel(/계약 \d+ 계약명/).last().fill('권한 변경 후 차단');await loginAs(context,'employee');await page.getByRole('button',{name:/일괄 저장/}).click();await expect(page.getByRole('heading',{name:'페이지를 찾을 수 없습니다'})).toBeVisible();
});
