/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 공식 투입 근거에 따른 이월 대상 검토.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 공식 투입 근거에 따른 이월 대상 검토: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import {loginAs,tokenFor} from './fixtures';
const employee='10000000-0000-4000-8000-000000000001';
test('dated carryover evidence review, correction history and own plain status preserve privacy',async({page,context})=>{
 await loginAs(context,'admin');await page.goto('/admin/leave/carryover');await page.getByLabel('이월 기준 연도').fill('2025');await page.getByRole('button',{name:'후보 근거 등록'}).click();
 await page.getByRole('dialog').getByRole('combobox',{name:/^직원/}).selectOption(employee);await page.getByLabel('원본 출처 / 대조 근거').fill('PRIVATE-SOURCE-2025 dated Nov30 deployment register row 17');await page.getByLabel('근거로 확인한 프로젝트 종료일').fill('2025-12-20');await page.getByRole('checkbox').check();await page.getByRole('button',{name:'근거 저장',exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();
 await page.getByRole('button',{name:'검토',exact:true}).click();await expect(page.getByRole('dialog')).not.toContainText('PRIVATE-SOURCE-2025');await expect(page.getByRole('dialog')).toContainText('버전 1');await page.getByRole('dialog').getByRole('combobox',{name:/^검토 결과/}).selectOption('CONFIRMED');await page.getByLabel('검토 메모').fill('PRIVATE-REVIEW candidate only; year-end balance not yet verified');await page.getByRole('button',{name:'검토 저장'}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await page.screenshot({path:'docs/screenshots/issue4-carryover-admin.png',fullPage:true});
 await page.getByRole('button',{name:'검토',exact:true}).click();await page.screenshot({path:'docs/screenshots/issue4-carryover-evidence.png',fullPage:true});await page.getByRole('button',{name:'근거 추가 / 정정'}).click();await page.getByLabel('원본 출처 / 대조 근거').fill('PRIVATE-SOURCE-CORRECTION dated Nov30 original row 18');await page.getByLabel('근거로 확인한 프로젝트 종료일').fill('2026-02-20');await page.getByRole('checkbox').check();await page.getByRole('button',{name:'근거 저장',exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await page.getByRole('button',{name:'검토',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('버전 3');await expect(page.getByRole('dialog')).toContainText('버전 1');await expect(page.getByRole('dialog')).not.toContainText('PRIVATE-SOURCE');await expect(page.getByRole('dialog')).not.toContainText('PRIVATE-REVIEW');await expect(page.getByRole('table')).not.toContainText('2026-02-20');
 // Managers can capture/correct/review without reading official project evidence back.
 const managerResponse=await page.goto('/admin/leave/carryover');const managerHtml=await managerResponse!.text();expect(managerHtml).not.toContain('PRIVATE-SOURCE');expect(managerHtml).not.toContain('PRIVATE-REVIEW');expect(managerHtml).not.toContain('2026-02-20');
 const adminHeaders={Authorization:'Bearer '+tokenFor('admin')};for(const table of ['leave_carryover_case','leave_carryover_evidence','leave_carryover_review_event']){const raw=await context.request.get('http://localhost:54329/rest/v1/'+table+'?select=id',{headers:adminHeaders});expect(await raw.json()).toEqual([]);}
 // CEO alone retains the full immutable originals and correction history.
 await loginAs(context,'ceo');await page.goto('/admin/leave/carryover');await page.getByLabel('이월 기준 연도').fill('2025');await expect(page.getByRole('table')).toContainText('2026-02-20');await page.getByRole('button',{name:'검토',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('PRIVATE-SOURCE-2025');await expect(page.getByRole('dialog')).toContainText('PRIVATE-SOURCE-CORRECTION');await expect(page.getByRole('dialog')).toContainText('PRIVATE-REVIEW');
 await loginAs(context,'employee');const response=await page.goto('/leave/carryover');expect(await response!.text()).not.toContain('PRIVATE-SOURCE');expect(await response!.text()).not.toContain('PRIVATE-REVIEW');expect(await response!.text()).not.toContain('2026-02-20');await page.getByLabel('이월 기준 연도').fill('2025');await expect(page.getByRole('table')).toContainText('근거 검토 중');await expect(page.getByRole('table')).toContainText('연말까지 프로젝트');await page.screenshot({path:'docs/screenshots/issue4-carryover-own.png',fullPage:true});
 for(const role of ['employee','leader','expense','it']){await loginAs(context,role);expect((await page.goto('/admin/leave/carryover'))!.status()).toBe(404);const headers={Authorization:'Bearer '+tokenFor(role)};const evidence=await context.request.get('http://localhost:54329/rest/v1/leave_carryover_evidence?select=id,snapshot',{headers});expect(await evidence.json()).toEqual([]);const forged=await context.request.post('http://localhost:54329/rest/v1/rpc/capture_carryover_evidence',{headers,data:{p_employee:employee,p_year:2025,p_mode:'MANUAL_RECONCILIATION',p_source:'FORGED',p_end:'2025-12-20',p_version:3,p_verified:true}});expect(forged.ok()).toBe(false);if(role!=='employee'){await page.goto('/leave/carryover');await page.getByLabel('이월 기준 연도').fill('2025');await expect(page.getByRole('table')).not.toContainText('2026-02-20');}}
});
