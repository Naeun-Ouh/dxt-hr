/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, node:crypto, ./fixtures, ../contracts-fixture.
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
import {randomUUID} from 'node:crypto';
import {loginAs,tokenFor} from './fixtures';
import {contractItem} from '../contracts-fixture';

test('deadline register filters, persistence, overdue signing and private decline reason',async({page,context,request})=>{
 const id=randomUUID(),declined=randomUUID();
 const rpc=async(role:string,name:string,data:object)=>request.post(`http://localhost:54329/rest/v1/rpc/${name}`,{headers:{Authorization:`Bearer ${tokenFor(role)}`},data});
 expect((await rpc('designated','create_employment_contracts',{p_items:[contractItem(id),contractItem(declined)],p_template:null})).ok()).toBe(true);
 for(const p_id of [id,declined])for(const p_action of ['READY_TO_SEND','SENT'])expect((await rpc('designated','transition_employment_contract',{p_id,p_version:1,p_action})).ok()).toBe(true);
 await loginAs(context,'admin');await page.goto(`/admin/contracts/${id}`);
 await page.getByLabel('서명 기한 (선택)').fill('2020-01-01');await page.getByRole('button',{name:'서명 기한 저장',exact:true}).click();
 await expect(page.locator('input[name=due_version]')).toHaveValue('1');await page.reload();await expect(page.getByLabel('서명 기한 (선택)')).toHaveValue('2020-01-01');
 await page.goto('/admin/contracts');await page.getByRole('button',{name:/기한 초과/}).click();await expect(page.getByRole('button',{name:/기한 초과/})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator(`a[href="/admin/contracts/${id}"]`)).toBeVisible();await page.getByLabel('계약 검색').fill('2020-01-01');await expect(page.locator(`a[href="/admin/contracts/${id}"]`)).toBeVisible();
 await page.screenshot({path:'docs/screenshots/issue47-contract-register.png',fullPage:true});
 await page.getByLabel('요청일 시작').fill('2099-01-01');await expect(page.locator(`a[href="/admin/contracts/${id}"]`)).toHaveCount(0);
 await loginAs(context,'employee');await page.goto(`/contracts/me/${id}`);await expect(page.getByLabel('서명 기한 (선택)')).toHaveCount(0);
 await page.screenshot({path:'docs/screenshots/issue47-contract-overdue.png',fullPage:true});
 const sign=page.locator('form').filter({has:page.getByRole('button',{name:'직원 서명',exact:true})});await sign.getByRole('checkbox').check();await sign.getByRole('button').click();await expect(page.getByText('직원 서명 완료 · 버전 1',{exact:false})).toBeVisible();
 expect((await rpc('employee','set_contract_due_date',{p_id:id,p_version:1,p_due_version:1,p_due:null})).ok()).toBe(false);
 await page.goto(`/contracts/me/${declined}`);await page.getByLabel('거절 사유 (선택)').fill('PRIVATE-BROWSER-REASON');await page.getByRole('button',{name:'서명 거절',exact:true}).click();await expect(page.getByText('PRIVATE-BROWSER-REASON',{exact:true})).toBeVisible();
 await loginAs(context,'admin');const response=await page.goto(`/admin/contracts/${declined}`);expect(await response!.text()).not.toContain('PRIVATE-BROWSER-REASON');await expect(page.getByText('PRIVATE-BROWSER-REASON',{exact:true})).toHaveCount(0);
 await loginAs(context,'expense');expect((await page.goto(`/contracts/me/${declined}`))?.status()).toBe(404);
});
