/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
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
import {loginAs} from './fixtures';
const employee='10000000-0000-4000-8000-000000000001',departing='10000000-0000-4000-8000-000000000005';
test('lifecycle workspace links existing tasks and scoped domains without changing employee state',async({page,context})=>{
 await loginAs(context,'admin');await page.goto('/admin/lifecycle');await expect(page.getByRole('heading',{name:'입퇴사 업무',exact:true})).toBeVisible();await expect(page.getByRole('table')).toContainText('온보딩');await expect(page.getByRole('table')).toContainText('오프보딩');await page.screenshot({path:'docs/screenshots/issue35-lifecycle-queue.png',fullPage:true});
 await page.goto('/admin/lifecycle/'+employee);await expect(page.getByRole('heading',{name:'체크리스트',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'근로계약',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'인사서류',exact:true})).toHaveCount(0);await expect(page.getByRole('link',{name:'휴가 원장 확인'})).toHaveAttribute('href','/admin/leave/'+employee);await page.screenshot({path:'docs/screenshots/issue35-lifecycle-detail.png',fullPage:true});
 await page.getByRole('link',{name:'담당자·상태 수정'}).first().click();await expect(page.getByRole('button',{name:'항목 저장'})).toBeVisible();
 await page.goto('/admin/lifecycle/'+departing);await expect(page.getByText('장비 미반납은 퇴사 완료를 차단하지 않습니다.',{exact:false})).toBeVisible();const html=await page.content();expect(html).not.toContain('CEO-ONLY');expect(html).not.toContain('resignation-letters');
 await loginAs(context,'designated');await page.goto('/admin/lifecycle/'+employee);await expect(page.getByRole('heading',{name:'인사서류',exact:true})).toBeVisible();await expect(page.getByRole('link',{name:'인사서류 확인'})).toHaveAttribute('href','/people/'+employee+'?tab=documents');
 for(const role of ['employee','leader','expense','it','division','combined']){await loginAs(context,role);for(const path of ['/admin/lifecycle','/admin/lifecycle/'+employee,'/admin/lifecycle/'+departing]){expect((await page.goto(path))!.status()).toBe(404);const rsc=await context.request.get(path,{headers:{RSC:'1'}});expect(await rsc.text()).not.toContain('CEO-ONLY');}}
});
