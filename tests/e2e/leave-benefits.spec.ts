/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, node:crypto, ./fixtures.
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
import {randomUUID} from 'node:crypto';
import {loginAs,tokenFor} from './fixtures';
test('manager previews and reconciles synthetic weekend benefit; reversal preserves evidence',async({page,context})=>{
 const id=randomUUID();const rpc=(role:string,name:string,data:unknown)=>context.request.post('http://localhost:54329/rest/v1/rpc/'+name,{headers:{Authorization:'Bearer '+tokenFor(role)},data});
 expect((await rpc('employee','submit_weekend_work',{p_id:id,p_day:'2026-09-12',p_start:540,p_end:1080,p_break:60,p_project:null,p_reason:'BENEFIT-UI-SYNTHETIC'})).ok()).toBeTruthy();
 expect((await rpc('leader','decide_weekend_work',{p_id:id,p_version:1,p_action:'APPROVED'})).ok()).toBeTruthy();
 await loginAs(context,'admin');await page.goto('/admin/leave/benefits');
 await page.getByRole('combobox',{name:'반영할 근거',exact:true}).selectOption(id);await page.getByRole('button',{name:'반영 미리보기',exact:true}).click();
 await expect(page.getByRole('heading',{name:'반영 계획',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'확인한 계획 반영'})).toBeDisabled();
 await page.getByRole('combobox',{name:'반영할 근거',exact:true}).selectOption('');await expect(page.getByRole('heading',{name:'반영 계획',exact:true})).toHaveCount(0);
 await page.getByRole('combobox',{name:'반영할 근거',exact:true}).selectOption(id);await page.getByRole('button',{name:'반영 미리보기',exact:true}).click();
 await page.getByRole('checkbox',{name:'원본 근무·연말 내역과 기지급 재원을 대조했습니다.'}).check();await page.getByRole('checkbox',{name:'회사 복지 재원이며 임금·수당 대체가 아님을 확인했습니다.'}).check();
 await page.getByRole('textbox',{name:'대조 근거 · 반영 사유',exact:true}).fill('SYNTHETIC-BENEFIT-RECONCILED');await page.screenshot({path:'docs/screenshots/leave-benefit-preview.png',fullPage:true});await page.getByRole('button',{name:'확인한 계획 반영'}).click();await expect(page.getByRole('status')).toContainText('확인된 재원을 반영했습니다.');
 await expect(page.locator('main')).not.toContainText('SYNTHETIC-BENEFIT-RECONCILED');const row=page.getByRole('row').filter({hasText:'회사 복지 대휴'});await expect(row).toContainText('회사 복지 대휴');await row.getByText('반영 정정',{exact:true}).click();await row.getByRole('textbox',{name:'정정 근거',exact:true}).fill('SYNTHETIC-BENEFIT-REVERSAL');await row.getByRole('button',{name:'미사용 반영 정정'}).click();await expect(row).toContainText('정정 완료 · 원본 보존');
 const workRow=page.getByRole('row').filter({hasText:'2026-09-12'});await workRow.getByText('승인 취소',{exact:true}).click();await workRow.getByRole('textbox',{name:'승인 취소 근거',exact:true}).fill('SYNTHETIC-CORRECT-WORK');await workRow.getByRole('button',{name:'근무 승인 취소 확인'}).click();await expect(workRow).toHaveCount(0);
 for(const role of ['employee','leader','expense','it']){await loginAs(context,role);expect((await page.goto('/admin/leave/benefits'))?.status()).toBe(404);expect((await rpc(role,'preview_leave_benefit',{p_kind:'WEEKEND',p_reference:id,p_source:null})).ok()).toBe(false);expect((await rpc(role,'reverse_leave_benefit',{p_operation:randomUUID(),p_version:1,p_reason:'FORGED-REVIEW'})).ok()).toBe(false);}
});
