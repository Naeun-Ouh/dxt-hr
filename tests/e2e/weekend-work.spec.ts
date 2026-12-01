/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures, node:crypto.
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
import {loginAs,tokenFor} from './fixtures';
import {randomUUID} from 'node:crypto';
test('weekend evidence registration and team review preserve no-grant notice and own isolation',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/leave/weekend-work');await page.getByRole('button',{name:'주말근무 등록',exact:true}).click();
 await page.getByLabel('근무일',{exact:true}).fill('2026-10-03');await page.getByLabel('근무 내용',{exact:true}).fill('WEEKEND-SYNTHETIC-PRIVATE');await page.getByRole('button',{name:'검토 요청'}).click();await expect(page.getByRole('status')).toContainText('근무 내역을 등록했습니다');await page.getByRole('button',{name:'주말근무 등록 닫기'}).click();
 const row=page.getByRole('row').filter({hasText:'WEEKEND-SYNTHETIC-PRIVATE'});await expect(row).toContainText('480분');await expect(row).toContainText('대기');await page.screenshot({path:'docs/screenshots/weekend-own.png',fullPage:true});
 await loginAs(context,'expense');await page.goto('/leave/weekend-work');await expect(page.getByText('WEEKEND-SYNTHETIC-PRIVATE')).toHaveCount(0);expect((await page.goto('/leave/weekend-work/approvals'))!.status()).toBe(404);
 await loginAs(context,'leader');await page.goto('/leave/weekend-work/approvals');await expect(page.getByText('대휴 잔액·임금에는 반영하지 않습니다.',{exact:false})).toBeVisible();await page.getByRole('row').filter({hasText:'WEEKEND-SYNTHETIC-PRIVATE'}).getByRole('button',{name:'근무 확인',exact:true}).click();await expect(page.getByRole('row').filter({hasText:'WEEKEND-SYNTHETIC-PRIVATE'})).toContainText('승인');await page.screenshot({path:'docs/screenshots/weekend-review.png',fullPage:true});
 await loginAs(context,'employee');await page.goto('/leave/weekend-work');await expect(page.getByRole('row').filter({hasText:'WEEKEND-SYNTHETIC-PRIVATE'}).getByRole('button',{name:'신청 취소'})).toHaveCount(0);
});
test('direct weekend RPC and RLS reject wrong owner/reviewer and leader self-approval',async({request})=>{
 const rpc=(role:string,name:string,data:unknown)=>request.post('http://localhost:54329/rest/v1/rpc/'+name,{headers:{Authorization:'Bearer '+tokenFor(role)},data});
 const id=randomUUID();expect((await rpc('leader','submit_weekend_work',{p_id:id,p_day:'2026-10-04',p_start:540,p_end:1080,p_break:60,p_project:null,p_reason:'LEADER-WEEKEND-PRIVATE'})).ok()).toBeTruthy();
 for(const role of ['leader','admin','employee'])expect((await rpc(role,'decide_weekend_work',{p_id:id,p_version:1,p_action:'APPROVED'})).ok()).toBeFalsy();
 expect((await rpc('employee','decide_weekend_work',{p_id:id,p_version:1,p_action:'CANCELLED'})).ok()).toBeFalsy();
 const peer=await request.get('http://localhost:54329/rest/v1/weekend_work?select=reason&id=eq.'+id,{headers:{Authorization:'Bearer '+tokenFor('employee')}});expect(await peer.json()).toEqual([]);
 expect((await rpc('leader','decide_weekend_work',{p_id:id,p_version:1,p_action:'CANCELLED'})).ok()).toBeTruthy();
});
