/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원이 작성하는 개인 경력과 프로필.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:crypto, ./project-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {projectDatabase,careerId,projectId,assignmentId,colleagueId} from './project-fixture';
import {asUser,personId} from './domain-fixture';
import {idFor} from './e2e/fixtures';
import ExcelJS from 'exceljs';
import {careerWorkbook} from '../src/lib/career/export';
import {elapsedMonths} from '../src/lib/career/types';
const values={project_id:projectId,prior_project_name:'',source_kind:'DXT',start_date:'2020-01-01',end_date:'2020-03-01',job_function:'',role:'',responsibilities:'',skills:[]};
const profile={first_it_start:'2010-01-01',education:['TEST 대학'],prior_employment:['TEST 이전 회사'],certificates:[],role_tags:['분석'],skill_tags:['SQL']};
/** database: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
async function database(){const db=await projectDatabase();for(const file of ['20261130023630_project_career_access.sql','20261130023712_independent_career_profiles.sql'])await db.exec(readFileSync('supabase/migrations/'+file,'utf8'));return db;}
test('independent career preserves legacy snapshot, owns dates, atomic batch and profile confirmation',async()=>{const db=await database();try{
 const before=(await db.query('select * from project_assignment order by id')).rows;
 const old=(await asUser(db,'employee',tx=>tx.query<{needs_review:boolean;project_id:string}>('select * from career where id=$1',[careerId]))).rows[0];assert.equal(old.needs_review,true);assert.equal(old.project_id,projectId);
 await asUser(db,'employee',tx=>tx.query('select save_career($1,$2,1)',[careerId,values]));const created=randomUUID();await asUser(db,'employee',tx=>tx.query('select save_career_batch($1)',[[{id:created,version:0,values:{...values,source_kind:'PRIOR',project_id:null,prior_project_name:'TEST 이전 경력'}}]]));
 assert.deepEqual((await db.query('select * from project_assignment order by id')).rows,before);assert.equal((await db.query<{assignment_id:string|null}>('select assignment_id from career where id=$1',[created])).rows[0].assignment_id,null);
 await assert.rejects(asUser(db,'employee',tx=>tx.query('select save_career_batch($1)',[[{id:randomUUID(),version:0,values},{id:randomUUID(),version:0,values:{...values,start_date:null}}]])));
 assert.equal((await db.query<{n:number}>('select count(*) n from career where employee_id=$1',[personId])).rows[0].n,2);
 await assert.rejects(asUser(db,'employee',tx=>tx.query('select save_career_workspace($1,$2,$3)',[profile,3,[{id:randomUUID(),version:0,values:{...values,start_date:null}}]])));assert.equal((await db.query<{first_it_start:string|null}>('select first_it_start from career_profile where employee_id=$1',[personId])).rows[0].first_it_start,null);
 const p=(await db.query<{version:number}>('select version from career_profile where employee_id=$1',[personId])).rows[0];await asUser(db,'employee',tx=>tx.query('select save_career_profile($1,$2)',[profile,p.version]));await asUser(db,'employee',tx=>tx.query('select confirm_career_profile($1)',[p.version+1]));assert.ok((await db.query<{confirmed_at:string|null}>('select confirmed_at from career_profile where employee_id=$1',[personId])).rows[0].confirmed_at);
 await asUser(db,'employee',tx=>tx.query('select save_career($1,$2,2)',[careerId,values]));assert.equal((await db.query<{confirmed_at:string|null}>('select confirmed_at from career_profile where employee_id=$1',[personId])).rows[0].confirmed_at,null);
 await assert.rejects(asUser(db,'employee',tx=>tx.query('select save_career($1,$2,2)',[careerId,values])));
 await assert.rejects(asUser(db,'employee',tx=>tx.query('select save_career($1,$2,0)',[randomUUID(),{...values,assignment_id:assignmentId}])));
}finally{await db.close();}});
test('career own RLS, explicit grants only, forged identities and admin edits denied',async()=>{const db=await database();try{
 await asUser(db,'employee',tx=>tx.query("select save_career_workspace($1,0,'null'::jsonb)",[profile]));
 for(const role of ['leader','admin','ceo','it','expense','division']){assert.equal((await asUser(db,role,tx=>tx.query('select * from career where employee_id=$1',[personId]))).rows.length,0);assert.equal((await asUser(db,role,tx=>tx.query('select * from career_profile where employee_id=$1',[personId]))).rows.length,0);await assert.rejects(asUser(db,role,tx=>tx.query('select save_career($1,$2,1)',[careerId,values])));await assert.rejects(asUser(db,role,tx=>tx.query('select request_career_update($1)',[personId])));}
 assert.equal((await asUser(db,'employee',tx=>tx.query('select * from career where employee_id=$1',[colleagueId]))).rows.length,0);
 await assert.rejects(asUser(db,'employee',tx=>tx.query('select save_career_profile($1,2)',[{...profile,employee_id:colleagueId}])));
 await assert.rejects(asUser(db,'employee',tx=>tx.query("update career_profile set confirmed_at=now() where employee_id=$1",[personId])));
 await db.query("update app_memberships set capabilities=array['CAREER_PROFILE_READ','CAREER_PROFILE_MANAGE'] where user_id=$1",[idFor('admin')]);assert.equal((await asUser(db,'admin',tx=>tx.query('select * from career_profile'))).rows.length,1);await asUser(db,'admin',tx=>tx.query('select request_career_update($1)',[personId]));assert.ok((await db.query<{update_requested_at:string|null}>('select update_requested_at from career_profile')).rows[0].update_requested_at);
 await assert.rejects(asUser(db,'admin',tx=>tx.query('select save_career($1,$2,1)',[careerId,values])));
 await db.query("update app_memberships set capabilities='{}' where user_id=$1",[idFor('admin')]);assert.equal((await asUser(db,'admin',tx=>tx.query('select * from career_profile'))).rows.length,0);
 await assert.rejects(db.transaction(async tx=>{await tx.exec('set local role anon');await tx.query('select save_career_batch($1)',[[]]);}));
}finally{await db.close();}});
test('career Excel contains selected profile fields only and elapsed months is explicitly elapsed time',async()=>{assert.equal(elapsedMonths('2020-01-31','2020-02-28'),0);assert.equal(elapsedMonths(null,'2026-01-01'),null);assert.equal(elapsedMonths('invalid','2026-01-01'),null);const buffer=await careerWorkbook([{id:personId,name:'TEST 직원',title:'개발자',hire_date:'2025-01-01'}],[],[],[]);assert.ok(buffer.byteLength>0);const book=new ExcelJS.Workbook();await book.xlsx.load(buffer);assert.deepEqual(book.worksheets.map(s=>s.name),['인력 프로필','선택 프로젝트 경력']);assert.equal(book.getWorksheet('선택 프로젝트 경력')!.rowCount,1);assert.equal(book.getWorksheet('인력 프로필')!.getCell('D2').value,'미확인');});

test('inactive membership and inactive employee deny every own career write even with a linked employee',async()=>{
 const db=await database();try{
 for(const disable of ["update app_memberships set status='INACTIVE' where user_id=(select auth_user_id from employee where id='"+personId+"')","update employee set employment_status='INACTIVE' where id='"+personId+"'"]){
 await db.exec(disable);
 assert.equal((await asUser(db,'employee',tx=>tx.query<{id:string|null}>('select current_employee_id() id'))).rows[0].id,null);
 for(const [sql,args] of [
 ['select save_career($1,$2,1)',[careerId,values]],
 ['select save_career_batch($1)',[[{id:randomUUID(),version:0,values}]]],
 ['select save_career_profile($1,0)',[profile]],
 ['select save_career_workspace($1,0,$2)',[profile,[]]],
 ['select confirm_career_profile(1)',[]],
 ] as [string,unknown[]][])await assert.rejects(asUser(db,'employee',tx=>tx.query(sql,args)),{code:'42501'});
 await db.exec("update app_memberships set status='ACTIVE' where user_id=(select auth_user_id from employee where id='"+personId+"')");
 }
 }finally{await db.close();}
});
