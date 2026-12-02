/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 권한에 따른 메뉴·화면 진입과 공통 작업 공간.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, ../src/lib/permissions, ../src/lib/routes, ../src/lib/workspaces.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {can,ROLES,type Principal,type Role} from '../src/lib/permissions';
import {resolveRoute} from '../src/lib/routes';
import {workspacesFor,workspaceFor,modeFor} from '../src/lib/workspaces';
/** person: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const person=(...roles:Role[]):Principal=>({id:'test',name:'테스트',roles,grants:[]});
const employeeLabels=['홈(마이페이지)','조직 / 직원','휴가','경비','내 커리어','증명서 발급','계약','자산'];
test('all additive role combinations keep own navigation and filter every management child',()=>{
 for(let mask=1;mask<2**ROLES.length;mask++){
  const p=person(...ROLES.filter((_,i)=>mask&(1<<i)));
  assert.deepEqual(workspacesFor(p,'employee').map(w=>w.label),employeeLabels);
  for(const mode of ['employee','admin'] as const)for(const w of workspacesFor(p,mode)){
   assert(w.links.length);for(const l of w.links){assert(can(p,resolveRoute(l.href.split('?')[0])!.capability));if(l.capability)assert(can(p,l.capability));}
  }
 }
 assert.deepEqual(workspacesFor(person('CEO'),'admin').map(w=>w.label),['급여관리','직원관리','조직관리','휴가관리','경비관리','프로젝트관리','증명서 발급 관리','계약관리','자산관리','환경설정']);
});
test('specialists only see their scoped workspaces, never global HR or secrets by navigation hints',()=>{
 assert.deepEqual(workspacesFor(person('TEAM_LEADER'),'admin').map(w=>w.id),['leave-admin']);
 assert.deepEqual(workspacesFor(person('TEAM_LEADER'),'admin').flatMap(w=>w.links.map(l=>l.href)),['/leave/approvals','/leave/weekend-work/approvals']);
 assert.deepEqual(workspacesFor(person('EXPENSE_ADMIN'),'admin').map(w=>w.id),['expense-admin']);
 assert.deepEqual(workspacesFor(person('IT_ADMIN'),'admin').map(w=>w.id),['asset-admin']);
 for(const role of ['EMPLOYEE','DIVISION_HEAD'] as const){assert.equal(workspacesFor(person(role),'admin').length,0);assert.equal(modeFor(person(role),'/people','admin'),'employee');}
 assert(!workspacesFor(person('ADMIN'),'admin').flatMap(w=>w.links).some(l=>l.href==='/admin/migration-review'));
 assert(workspacesFor({...person('ADMIN'),grants:['PRIVATE_HR_ACCESS']},'admin').flatMap(w=>w.links).some(l=>l.href==='/admin/migration-review'));
});
test('existing details and team routes activate the correct workspace without revoking self access',()=>{
 const p=person('CEO');
 for(const [path,mode,id] of [['/me','employee','home'],['/people/employee-id','employee','people'],['/expenses/items/item/edit','employee','expenses'],['/career/new','employee','projects'],['/admin/contracts/seals','admin','contract-admin'],['/admin/lifecycle/id','admin','employees'],['/leave/weekend-work/approvals','admin','leave-admin']] as const)assert.equal(workspaceFor(p,mode,path)?.id,id);
 assert.equal(modeFor(p,'/assets/me',null),'employee');
 assert.equal(modeFor(p,'/organization','admin'),'admin');
 assert.equal(modeFor(person('TEAM_LEADER'),'/leave/approvals',null),'admin');
});
