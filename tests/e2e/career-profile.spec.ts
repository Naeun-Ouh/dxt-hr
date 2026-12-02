/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원이 작성하는 개인 경력과 프로필.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, exceljs, ./fixtures, ../domain-fixture, ../project-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test,expect} from '@playwright/test';
import ExcelJS from 'exceljs';
import {loginAs,tokenFor} from './fixtures';
import {personId} from '../domain-fixture';
import {careerId,colleagueId,projectId} from '../project-fixture';
test('independent career authoring, profile confirmation and selected Excel retain own scope',async({page,context})=>{
 await loginAs(context,'employee');await page.goto('/career');await expect(page.getByRole('heading',{name:'내 커리어 프로필'})).toBeVisible();await expect(page.getByRole('cell',{name:'기존 자료 확인 필요 경력 보관',exact:true})).toBeVisible();
 await page.getByLabel('IT 경력 시작일',{exact:true}).fill('2010-01');await page.getByRole('button',{name:'+ 학력 추가',exact:true}).click();await page.getByLabel('학력 1 학교명',{exact:true}).fill('TEST 대학');await page.getByRole('textbox',{name:'기술 태그',exact:true}).fill('SQL,LIMS');await page.getByRole('button',{name:'기술 태그 추가',exact:true}).click();await page.getByRole('button',{name:'프로필 저장',exact:true}).click();await expect(page.getByRole('button',{name:'프로필 저장',exact:true})).toBeEnabled();await page.reload();await expect(page.getByLabel('학력 1 학교명',{exact:true})).toHaveValue('TEST 대학');
 await page.getByLabel('1행 시작일',{exact:true}).fill('2020-01-01');await page.getByLabel('1행 종료일',{exact:true}).fill('2020-04-30');await page.getByLabel('1행 수행 업무',{exact:true}).fill('TEST 독립 경력 업무');await page.getByRole('button',{name:'경력 일괄 저장',exact:true}).click();await expect(page.getByRole('button',{name:'경력 일괄 저장',exact:true})).toBeEnabled();await expect(page.getByRole('cell',{name:'기존 자료 확인 필요 경력 보관',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'+ 경력 추가',exact:true}).click();await page.getByLabel('2행 경력 구분',{exact:true}).selectOption('PRIOR');await page.getByLabel('2행 이전 프로젝트',{exact:true}).fill('TEST 이전 회사 프로젝트');await page.getByLabel('2행 시작일',{exact:true}).fill('2019-01');await page.getByRole('button',{name:'경력 일괄 저장',exact:true}).click();await expect(page.getByRole('button',{name:'경력 일괄 저장',exact:true})).toBeEnabled();await expect(page.getByRole('button',{name:'추가 취소',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'최신 정보로 확인',exact:true}).click();await expect(page.getByRole('button',{name:'최신 정보로 확인',exact:true})).toBeEnabled();await page.reload();expect(await page.getByLabel(/\d+행 시작일/).evaluateAll(nodes=>nodes.map(n=>(n as HTMLInputElement).value))).toEqual(expect.arrayContaining(['2020-01-01','2019-01']));await expect(page.getByLabel('IT 경력 시작일',{exact:true})).toHaveValue('2010-01');await expect(page.locator('main')).not.toContainText('NaN');await page.screenshot({path:'docs/screenshots/issue63-career-own.png',fullPage:true});
 const headers={Origin:'http://localhost:3100'},form={employee_ids:JSON.stringify([personId]),career_ids:JSON.stringify([careerId])};const own=await context.request.post('/api/career/export',{headers,form});expect(own.ok()).toBeTruthy();expect(own.headers()['cache-control']).toBe('private, no-store');const book=new ExcelJS.Workbook();await book.xlsx.load(new Uint8Array(await own.body()).buffer);expect(book.getWorksheet('선택 프로젝트 경력')!.rowCount).toBe(2);expect(JSON.stringify(book.model)).toContain('TEST 독립 경력 업무');expect(JSON.stringify(book.model)).not.toContain('TEST 이전 회사 프로젝트');expect(JSON.stringify(book.model)).not.toContain('SK hynix');
 const bad=await context.request.post('/api/career/export',{headers,form:{employee_ids:JSON.stringify([colleagueId]),career_ids:'[]'}});expect(bad.ok()).toBeFalsy();await page.goto(`/people/${colleagueId}?tab=career`);await expect(page.getByText('동료 전용 경력 내용',{exact:true})).toHaveCount(0);
 const rpc=await context.request.post('http://localhost:54329/rest/v1/rpc/save_career',{headers:{Authorization:`Bearer ${tokenFor('employee')}`},data:{p_id:'50000000-0000-4000-8000-000000000002',p_expected_version:1,p_values:{project_id:projectId,source_kind:'DXT',start_date:'2020-01-01',skills:[]}}});expect(rpc.ok()).toBeFalsy();
 await loginAs(context,'leader');expect((await context.request.post('/api/career/export',{headers,form})).ok()).toBeFalsy();await loginAs(context,'admin');expect((await context.request.post('/api/career/export',{headers,form})).ok()).toBeFalsy();
 await loginAs(context,'careerAdmin');await page.goto('/admin/career');await expect(page.getByRole('heading',{name:'인력 프로필',exact:true})).toBeVisible();await page.getByLabel('직원 검색',{exact:true}).fill('김테스트');await page.getByRole('button',{name:'업데이트 요청',exact:true}).click();await expect(page.getByRole('status')).toContainText('업데이트 요청을 기록');expect((await context.request.post('/api/career/export',{headers,form})).ok()).toBeTruthy();await page.screenshot({path:'docs/screenshots/issue63-career-admin.png',fullPage:true});
});
