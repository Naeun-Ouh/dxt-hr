/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 재직·퇴직증명서 요청과 고정 PDF.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, sharp, node:fs, node:os, node:path, node:crypto.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {PDFDocument,PDFName,PDFRawStream} from 'pdf-lib';
import {loginAs,tokenFor} from './fixtures';
test('employee certificate request, HR stamped issuance, own download and immutable evidence',async({page,context,request})=>{
 test.setTimeout(90000);let createdSeal=false;try{await loginAs(context,'employee');await page.goto('/certificates/me');
 await page.getByRole('button',{name:'재직증명서 발급 요청'}).click();await page.getByLabel('제출처 / 용도').fill('Issue32 TEST 은행');await page.getByLabel('요청 메모').fill('테스트 데이터');await page.getByRole('button',{name:'요청하기',exact:true}).click();
 await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.getByRole('row').filter({hasText:'Issue32 TEST 은행'})).toContainText('요청대기');await page.screenshot({path:'docs/screenshots/issue32-employee-requests.png',fullPage:true});
 await loginAs(context,'admin');await page.goto('/admin/contracts/seals');const seal=await sharp({create:{width:120,height:120,channels:4,background:'#bf2440'}}).png().toBuffer();await page.getByLabel('대표자명').fill('TEST 대표자');await page.getByLabel('직인 이미지').setInputFiles({name:'TEST.png',mimeType:'image/png',buffer:seal});await page.getByRole('button',{name:/직인 (등록|교체) 및 활성화/}).click();await expect(page.getByRole('img',{name:'현재 활성 회사 직인'})).toBeVisible();createdSeal=true;
 await page.goto('/admin/certificates');await page.getByRole('row').filter({hasText:'Issue32 TEST 은행'}).getByRole('button',{name:'검토'}).click();await page.screenshot({path:'docs/screenshots/issue32-admin-review.png',fullPage:true});await page.getByRole('button',{name:'승인 및 발급'}).click();await expect(page.getByRole('dialog')).not.toBeVisible({timeout:30000});
 const row=page.getByRole('row').filter({hasText:'Issue32 TEST 은행'});await expect(row).toContainText('발급완료');const url=(await row.getByRole('link',{name:'PDF 다운로드'}).getAttribute('href'))!;const id=url.split('/')[3];
 await loginAs(context,'employee');const response=await context.request.get(url);expect(response.ok()).toBe(true);expect(response.headers()['cache-control']).toContain('private, no-store');const bytes=await response.body();expect(bytes.byteLength).toBeLessThanOrEqual(4*1024*1024);const pdf=await PDFDocument.load(bytes);expect(pdf.context.enumerateIndirectObjects().some(([,obj])=>obj instanceof PDFRawStream&&obj.dict.get(PDFName.of('Subtype'))===PDFName.of('Image'))).toBe(true);writeFileSync(join(tmpdir(),'issue32-certificate.pdf'),bytes);
 const result=await request.get(`http://localhost:54329/rest/v1/hr_certificate?select=id,pdf_sha256,pdf_path&id=eq.${id}`,{headers:{Authorization:`Bearer ${tokenFor('employee')}`}});const [record]=await result.json();expect(record.pdf_sha256).toBe(createHash('sha256').update(bytes).digest('hex'));
 for(const role of ['expense','leader','it']){await loginAs(context,role);expect((await context.request.get(url)).status()).toBe(404);expect((await page.goto('/admin/certificates'))?.status()).toBe(404);const listing=await request.get(`http://localhost:54329/rest/v1/hr_certificate?select=id&id=eq.${id}`,{headers:{Authorization:`Bearer ${tokenFor(role)}`}});expect(await listing.json()).toEqual([]);expect((await request.get(`http://localhost:54329/storage/v1/object/authenticated/hr-certificates/${record.pdf_path}`,{headers:{Authorization:`Bearer ${tokenFor(role)}`}})).status()).toBe(403);}
 await loginAs(context,'admin');await page.goto('/admin/contracts/seals');await page.getByLabel('대표자명').fill('교체 TEST 대표');await page.getByLabel('직인 이미지').setInputFiles({name:'TEST2.png',mimeType:'image/png',buffer:seal});await page.getByRole('button',{name:'직인 교체 및 활성화'}).click();await expect(page.getByRole('img',{name:'현재 활성 회사 직인'})).toBeVisible();await loginAs(context,'employee');expect(await (await context.request.get(url)).body()).toEqual(bytes);
 await page.goto('/certificates/me');await page.getByRole('row').filter({hasText:'Issue32 TEST 은행'}).getByRole('button',{name:'상세'}).click();await page.screenshot({path:'docs/screenshots/issue32-issued.png',fullPage:true});
 }finally{if(createdSeal){await loginAs(context,'admin');await page.goto('/admin/contracts/seals');await page.getByRole('button',{name:'직인 사용 중지',exact:true}).click();await expect(page.getByRole('img',{name:'현재 활성 회사 직인'})).toHaveCount(0);}}
});
test('certificate forged owner and unauthorized review fail; rejection produces no PDF',async({page,context,request})=>{
 const id='d3200000-0000-4000-8000-000000000080';const rpc=(role:string,name:string,data:object)=>request.post(`http://localhost:54329/rest/v1/rpc/${name}`,{headers:{Authorization:`Bearer ${tokenFor(role)}`},data});
 expect((await rpc('employee','request_hr_certificate',{p_id:id,p_purpose:'Forged',p_note:'',employee_id:'10000000-0000-4000-8000-000000000002'})).ok()).toBe(false);
 expect((await rpc('employee','request_hr_certificate',{p_id:id,p_purpose:'Issue32 TEST 반려',p_note:''})).ok()).toBe(true);
 for(const role of ['employee','leader','expense'])expect((await rpc(role,'review_hr_certificate',{p_id:id,p_action:'APPROVED',p_reason:''})).ok()).toBe(false);
 await loginAs(context,'admin');await page.goto('/admin/certificates');await expect(page.getByText('활성 회사 직인이 없습니다.',{exact:false})).toBeVisible();await page.getByRole('button',{name:'발급 정보 설정'}).click();await expect(page.getByRole('dialog').getByText('회사명: 미설정 · 대표자명: 미설정')).toBeVisible();await page.getByRole('button',{name:'증명서 발급 정보 닫기'}).click();await page.getByRole('row').filter({hasText:'Issue32 TEST 반려'}).getByRole('button',{name:'검토'}).click();await expect(page.getByRole('button',{name:'승인 및 발급'})).toBeDisabled();await page.getByLabel('반려 사유').fill('제출처 확인 후 다시 요청');await page.getByRole('button',{name:'반려',exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.getByRole('row').filter({hasText:'Issue32 TEST 반려'})).toContainText('반려');expect((await context.request.get(`/api/certificates/${id}/pdf`)).status()).toBe(404);
});
