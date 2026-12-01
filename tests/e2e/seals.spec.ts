/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 <svg width=.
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
import sharp from 'sharp';
import {PDFDocument,PDFName,PDFRawStream} from 'pdf-lib';
import {writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loginAs,tokenFor} from './fixtures';
import {contractItem} from '../contracts-fixture';
const id='c0000000-0000-4000-8000-000000000080';
test('private seal management, server authorization, sealed PDF and replacement preserve history',async({page,context,request})=>{
 test.setTimeout(90000);
 const seal=await sharp(Buffer.from('<svg width="200" height="200"><rect x="10" y="10" width="180" height="180" rx="12" fill="none" stroke="#b82230" stroke-width="8"/><text x="100" y="90" text-anchor="middle" font-size="38" fill="#b82230">TEST</text><text x="100" y="140" text-anchor="middle" font-size="30" fill="#b82230">SEAL</text></svg>')).png().toBuffer();
 for(const role of ['employee','leader','it']){await loginAs(context,role);expect((await page.goto('/admin/contracts/seals'))?.status()).toBe(404);}
 await loginAs(context,'admin');await page.goto('/admin/contracts/seals');
 await page.getByLabel('대표자명').fill('테스트 대표');await page.getByLabel('직인 이미지').setInputFiles({name:'test-seal.png',mimeType:'image/png',buffer:seal});await page.getByRole('button',{name:'직인 등록 및 활성화'}).click();
 await expect(page.getByRole('img',{name:'현재 활성 회사 직인'})).toBeVisible();
 const image=page.getByRole('img',{name:'현재 활성 회사 직인'}),src=(await image.getAttribute('src'))!;
 const preview=await context.request.get(src);expect(preview.ok()).toBe(true);expect(preview.headers()['cache-control']).toContain('no-store');
 await page.screenshot({path:'docs/screenshots/contracts-seal-management.png',fullPage:true});
 const sealId=src.split('/').at(-1)!;
 for(const role of ['employee','leader','expense']){await loginAs(context,role);expect((await context.request.get(src)).status()).toBe(404);expect((await request.get(`http://localhost:54329/storage/v1/object/authenticated/company-seals/${sealId}/seal.png`,{headers:{Authorization:`Bearer ${tokenFor(role)}`}})).status()).toBe(403);}
 // Replay an already-rendered manager action after changing the session.
 await loginAs(context,'admin');await page.goto('/admin/contracts/seals');await page.getByLabel('직인 이미지').setInputFiles({name:'test-seal.png',mimeType:'image/png',buffer:seal});await loginAs(context,'employee');await page.getByRole('button',{name:'직인 교체 및 활성화'}).click();await expect(page.getByRole('heading',{name:'페이지를 찾을 수 없습니다'})).toBeVisible();
 const rpc=async(name:string,data:object)=>{const r=await request.post(`http://localhost:54329/rest/v1/rpc/${name}`,{headers:{Authorization:`Bearer ${tokenFor('designated')}`},data});expect(r.ok()).toBe(true);};
 await rpc('create_employment_contracts',{p_items:[contractItem(id)],p_template:null});for(const action of ['READY_TO_SEND','SENT'])await rpc('transition_employment_contract',{p_id:id,p_version:1,p_action:action});
 await loginAs(context,'employee');await page.goto('/contracts/me');await page.screenshot({path:'docs/screenshots/contracts-my-list.png',fullPage:true});await page.goto(`/contracts/me/${id}`);const employee=page.locator('form').filter({has:page.getByRole('button',{name:'직원 서명',exact:true})});await expect(employee.getByRole('button')).toBeDisabled();await employee.getByRole('checkbox').check();await employee.getByRole('button').click();await expect(page.getByText('직원 서명 완료 · 버전 1',{exact:false})).toBeVisible();
 await loginAs(context,'ceo');await page.goto(`/admin/contracts/${id}`);await page.screenshot({path:'docs/screenshots/contracts-ceo-seal.png',fullPage:true});const company=page.locator('form').filter({has:page.getByRole('button',{name:'CEO 회사 서명',exact:true})});await company.getByRole('checkbox').check();await company.getByRole('button').click();await expect(page.getByRole('link',{name:'완료 PDF 다운로드'})).toBeVisible({timeout:30000});
 const before=await context.request.get(`/api/contracts/${id}/pdf`);expect(before.ok()).toBe(true);const bytes=await before.body();const pdf=await PDFDocument.load(bytes);expect(pdf.context.enumerateIndirectObjects().some(([,obj])=>obj instanceof PDFRawStream&&obj.dict.get(PDFName.of('Subtype'))===PDFName.of('Image'))).toBe(true);writeFileSync(join(tmpdir(),'contract-sealed-example.pdf'),bytes);
 await page.goto('/admin/contracts/seals');await page.getByLabel('대표자명').fill('교체 대표');await page.getByLabel('직인 이미지').setInputFiles({name:'replacement.png',mimeType:'image/png',buffer:seal});await page.getByRole('button',{name:'직인 교체 및 활성화'}).click();await expect(page.getByRole('img',{name:'현재 활성 회사 직인'})).not.toHaveAttribute('src',src);
 await loginAs(context,'employee');const after=await context.request.get(`/api/contracts/${id}/pdf`);expect(await after.body()).toEqual(bytes);expect((await context.request.get(src)).status()).toBe(404);
});
