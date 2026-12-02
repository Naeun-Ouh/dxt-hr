/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** PO D01/D03/D06/D07 합성 PostgreSQL 집중 검증.
 * 기존 Master·RLS·감사 이력 재사용, 운영 원본/Import/권한 부여 없음.
 * 입력: 합성 역할과 변조 payload. 출력: 저장 결과/거부 코드. 변경 시 브라우저 폼과 함께 확인한다. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import {legacyExpenseDatabase} from './legacy-expense-fixture';import {asUser,personId,departmentId} from './domain-fixture';import {projectId,careerId} from './project-fixture';import {idFor} from './e2e/fixtures';
import {assignmentStatus,vehicleAmount} from '../src/lib/expenses/project-set';import {validateCareerPayload} from '../src/lib/career/validation';import {validateCommercial} from '../src/lib/projects/commercial';import {can} from '../src/lib/permissions';
/** fixture: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function fixture(){const db=await legacyExpenseDatabase();
 for(const name of ['20261130023630_project_career_access.sql','20261130023712_independent_career_profiles.sql','20261130023814_project_commercial_workspace.sql','20261130031901_project_document_verified_finalize.sql','202612010001_master_review_crud.sql','20261201131129_payroll_records.sql','20261202031854_expense_set_project_money.sql','20261202100419_owner_policy_completion.sql'])await db.exec(readFileSync('supabase/migrations/'+name,'utf8'));return db;}
const profile={first_it_start:'2015-02-01',first_it_precision:'MONTH',education:[{name:'TEST 대학',detail:'전공',start:'2010-03',end:'2014-02',level:'졸업'}],prior_employment:[{name:'TEST 회사',start:'2014-03',end:'2015-01'}],certificates:[{name:'TEST 자격',detail:'TEST 기관',start:'2014-06'}],role_tags:['설계'],skill_tags:['SQL']};
const career={source_kind:'PRIOR',project_id:null,prior_project_name:'TEST 이전 프로젝트',start_date:'2014-03-01',end_date:'2014-04-01',date_precision:'MONTH',customer_name:'TEST 고객',skills:['SQL']};
test('unknown periods differ from confirmed empty; exact integer fuel boundaries and nonCEO stale grants',()=>{
 assert.equal(assignmentStatus({id:projectId,name:'TEST'},'2026-01-01'),'UNKNOWN');assert.equal(assignmentStatus({id:projectId,name:'TEST',periods:[]},'2026-01-01'),'OUTSIDE');assert.equal(assignmentStatus(undefined,'2026-01-01'),'UNKNOWN');
 for(const [unit,count] of [[100000000,1000],[99999999,999],[273218,3],[9,1],[10,1],[11,1]]){assert.equal(vehicleAmount('FUEL',unit,count),Number(BigInt(unit)*BigInt(count)/10n*10n));assert.equal(vehicleAmount('TOLL',unit,count),unit*count);}
 assert(Number.isNaN(vehicleAmount('FUEL',1.1,3)));assert(Number.isNaN(vehicleAmount('FUEL',100000001,1)));
 for(const role of ['ADMIN','EMPLOYEE','TEAM_LEADER','DIVISION_HEAD','IT_ADMIN','EXPENSE_ADMIN'] as const)assert.equal(can({id:'TEST',name:'TEST',roles:[role],grants:['PAYROLL_READ','PAYROLL_MANAGE','PRIVATE_HR_ACCESS']},'PAYROLL_READ'),false);
 validateCareerPayload('profile',profile);for(const patch of [{education:[{name:'',start:'2020-01'}]},{certificates:[{name:'TEST',start:'2026-13'}]},{prior_employment:[{name:'TEST',start:'2026-10',end:'2025-01'}]},{employee_id:personId}])assert.throws(()=>validateCareerPayload('profile',{...profile,...patch}));
 validateCareerPayload('rows',[{id:randomUUID(),version:0,values:career}]);assert.throws(()=>validateCareerPayload('rows',[{id:randomUUID(),version:0,values:{...career,start_date:'2014-03-15'}}]));
});
test('combined DB: title placement does not grant roles, hierarchy cycles rejected; new won contracts enforced and old decimals preserved',async()=>{
 const db=await fixture();try{
 const memberships=(await db.query('select * from app_memberships order by user_id')).rows;
 await assert.rejects(asUser(db,'employee',tx=>tx.query('select update_employee_placement($1,1,$2,$3)',[personId,'팀장',departmentId])),{code:'42501'});
 const v=(await db.query<{version:number}>('select version from employee where id=$1',[personId])).rows[0].version;
 await asUser(db,'ceo',tx=>tx.query('select update_employee_placement($1,$2,$3,$4)',[personId,v,'팀장',departmentId]));await assert.rejects(asUser(db,'ceo',tx=>tx.query('select update_employee_placement($1,$2,$3,null)',[personId,v,'본부장'])),{code:'40001'});
 assert.deepEqual((await db.query('select * from app_memberships order by user_id')).rows,memberships);
 const org=randomUUID();await db.query('insert into organization(id,name,parent_id) values($1,$2,$3)',[org,'TEST 하위',departmentId]);await assert.rejects(asUser(db,'ceo',tx=>tx.query('update organization set parent_id=$1,version=version+1 where id=$2',[org,departmentId])),{code:'23514'});
 const c={id:randomUUID(),version:0,title:'TEST 계약',contract_date:null,amount:'100000',currency:'KRW',vat:'EXCLUDED',verification:'UNKNOWN',reference:null};
 for(const patch of [{amount:'1.5'},{currency:'USD'},{vat:'UNKNOWN'}]){assert.throws(()=>validateCommercial([{...c,...patch}],[]));await assert.rejects(asUser(db,'ceo',tx=>tx.query('select save_project_commercial($1,$2,$3)',[projectId,[{...c,...patch}],[]])),{code:'23514'});}
 await asUser(db,'ceo',tx=>tx.query('select save_project_commercial($1,$2,$3)',[projectId,[c],[]]));await assert.rejects(asUser(db,'ceo',tx=>tx.query('select save_project_commercial($1,$2,$3)',[projectId,[{...c,version:1,amount:'1.25'}],[]])),{code:'23514'});await db.query("update project_contract set amount=1.25,vat='UNKNOWN' where id=$1",[c.id]);await asUser(db,'ceo',tx=>tx.query('select save_project_commercial($1,$2,$3)',[projectId,[{...c,version:1,amount:'1.25',vat:'UNKNOWN',title:'TEST 보존'}],[]]));assert.equal(Number((await db.query<{amount:number}>('select amount from project_contract where id=$1',[c.id])).rows[0].amount),1.25);
 }finally{await db.close();}
});
test('combined DB: structured own career months, validation, archive/replay, cross-user denial and Assignment independence',async()=>{
 const db=await fixture();try{
 const assignments=(await db.query('select * from project_assignment order by id')).rows;
 await asUser(db,'employee',tx=>tx.query('select save_career_profile($1,0)',[profile]));const id=randomUUID();await asUser(db,'employee',tx=>tx.query('select save_career($1,$2,0)',[id,career]));
 const p=(await asUser(db,'employee',tx=>tx.query<{education:unknown;version:number}>('select * from career_profile'))).rows[0];assert.deepEqual(p.education,profile.education);
 for(const invalid of [{education:[{name:'bad',start:'2025-13'}]},{education:[{name:'bad',start:'2025-12',end:'2025-01'}]},{employee_id:randomUUID()}])await assert.rejects(asUser(db,'employee',tx=>tx.query('select save_career_profile($1,$2)',[{...profile,...invalid},p.version])),{code:'23514'});
 for(const role of ['expense','leader','admin','ceo']){assert.equal((await asUser(db,role,tx=>tx.query('select id from career where id=$1',[id]))).rows.length,0);await assert.rejects(asUser(db,role,tx=>tx.query('select archive_own_career($1,1)',[id])));}
 await asUser(db,'employee',tx=>tx.query('select archive_own_career($1,1)',[id]));await assert.rejects(asUser(db,'employee',tx=>tx.query('select archive_own_career($1,1)',[id])));assert.equal((await db.query('select * from career where id=$1 and archived_at is not null',[id])).rows.length,1);
 await assert.rejects(asUser(db,'employee',tx=>tx.query('select save_career($1,$2,2)',[id,career])));assert.deepEqual((await db.query('select * from project_assignment order by id')).rows,assignments);assert.equal((await db.query('select id from career where id=$1',[careerId])).rows.length,1);
 // 비CEO에 남아 있는 예전 grant는 DB 함수에서도 무효.
 await db.query("update app_memberships set capabilities=array['PAYROLL_READ','PAYROLL_MANAGE'] where user_id=$1",[idFor('admin')]);assert.equal((await asUser(db,'admin',tx=>tx.query<{allowed:boolean}>("select has_payroll_capability('PAYROLL_READ') allowed"))).rows[0].allowed,false);
 }finally{await db.close();}
});
