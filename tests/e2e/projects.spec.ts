/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { test, expect } from '@playwright/test';
import { loginAs } from './fixtures';
const project='30000000-0000-4000-8000-000000000001', otherAssignment='40000000-0000-4000-8000-000000000002';
const person='10000000-0000-4000-8000-000000000001';
test('project and assignment CRUD, filters, extension history and stale project edits',async({page,context})=>{
 await loginAs(context,'ceo');await page.goto('/admin/projects');
 await page.getByRole('link',{name:'+ 프로젝트 등록'}).click();
 await page.getByLabel('고객사',{exact:true}).fill('브라우저 고객사');await page.getByLabel('프로젝트명').fill('브라우저 프로젝트');
 await page.getByLabel('시작일',{exact:true}).fill('2026-01-01');await page.getByLabel('현재 종료일').fill('2026-12-31');
 await page.getByLabel('근무지').fill('서울');await page.getByRole('combobox',{name:'PM',exact:true}).selectOption(person);await page.getByRole('combobox',{name:'상태',exact:true}).selectOption('ACTIVE');
 await page.getByRole('button',{name:'프로젝트 저장'}).click();await expect(page.getByRole('status')).toHaveText('저장했습니다.');
 const path=new URL(page.url()).pathname;
 await page.getByRole('link',{name:'+ 투입 추가'}).click();await page.getByRole('combobox',{name:'직원',exact:true}).selectOption(person);await page.getByLabel('투입 역할').fill('테스트 역할');
 await page.getByLabel('투입 시작일').fill('2026-03-01');await page.getByLabel('투입 종료일').fill('2026-09-30');await page.getByLabel('투입 상태').selectOption('ACTIVE');
 await page.getByRole('button',{name:'투입 저장'}).click();await expect(page.getByRole('cell',{name:'테스트 역할',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'수정',exact:true}).click();await page.getByLabel('투입 역할').fill('수정된 역할');await page.getByRole('button',{name:'투입 저장'}).click();await expect(page.getByRole('cell',{name:'수정된 역할',exact:true})).toBeVisible();
 await page.getByRole('row').filter({hasText:'수정된 역할'}).locator('summary').click();await page.getByRole('button',{name:'삭제 확인'}).click();await expect(page.getByRole('cell',{name:'수정된 역할',exact:true})).toHaveCount(0);
 await page.locator('main > .delete-record summary').click();await page.getByRole('button',{name:'삭제 확인'}).click();await expect(page).toHaveURL(/\/admin\/projects\?deleted=1/);
 expect((await page.goto(path))!.status()).toBe(404);
 await page.goto(`/admin/projects/${project}`);
 await page.getByLabel('새 종료일').fill('2027-03-31');await page.getByRole('button',{name:'종료일 변경'}).click();await expect(page.getByRole('status')).toHaveText('저장했습니다.');
 await expect(page.locator('.extension-section').getByRole('cell',{name:'2026-12-31',exact:true})).toBeVisible();await expect(page.getByRole('cell',{name:'2027-03-31',exact:true})).toBeVisible();
 const other=await context.newPage();await page.goto(`/admin/projects/${project}/edit`);await other.goto(`/admin/projects/${project}/edit`);
 await page.getByLabel('근무지').fill('이천 / 원격');await page.getByRole('button',{name:'프로젝트 저장'}).click();await expect(page.getByRole('status')).toHaveText('저장했습니다.');
 await other.getByRole('button',{name:'프로젝트 저장'}).click();await expect(other.locator('.form-error[role=alert]')).toContainText('다른 사용자가 변경했습니다');await other.close();
 await page.screenshot({path:'docs/screenshots/phase3-project-detail.png',fullPage:true});
 await page.goto('/admin/projects');await page.getByLabel('프로젝트 검색').fill('없는 프로젝트');await page.getByRole('button',{name:'검색',exact:true}).click();await expect(page.getByText('조건에 맞는 프로젝트가 없습니다.')).toBeVisible();
 await page.goto('/admin/projects');await page.screenshot({path:'docs/screenshots/phase3-project-list.png',fullPage:true});
});
test('official project deep links and employee project tabs fail closed outside CEO',async({page,context})=>{
 for(const user of ['employee','leader','admin','designated','careerAdmin','expense','it','division']){
  await loginAs(context,user);
  for(const url of ['/admin/projects','/admin/resources','/projects/team','/projects/me',`/projects/assignments/${otherAssignment}`,`/people/${person}?tab=projects`])expect((await page.goto(url))!.status(),user+url).toBe(404);
  const rsc=await context.request.get(`/projects/assignments/${otherAssignment}`,{headers:{RSC:'1'}});expect(await rsc.text()).not.toContain('팀 동료 역할');
 }
});
test('CEO retains existing resource coverage and assignment action checks session at submit',async({page,context})=>{
 await loginAs(context,'ceo');expect((await page.goto('/projects/team'))!.status()).toBe(200);await page.goto('/admin/resources?year=2026');
 await expect(page.getByRole('row').filter({has:page.getByText('김테스트',{exact:true})})).toContainText('365일');
 await page.goto(`/admin/projects/${project}?assignment=new`);await page.getByRole('combobox',{name:'직원',exact:true}).selectOption(person);await page.getByLabel('투입 역할').fill('권한 없는 투입');await loginAs(context,'employee');
 await page.getByRole('button',{name:'투입 저장'}).click();await expect(page.getByRole('heading',{name:'페이지를 찾을 수 없습니다'})).toBeVisible();
});
