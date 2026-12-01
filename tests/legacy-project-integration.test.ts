/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:crypto, ./legacy-expense-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {legacyExpenseDatabase,legacyBatch,legacyRecord} from './legacy-expense-fixture';
import {asUser,personId} from './domain-fixture';
import {projectId,secondProjectId} from './project-fixture';

test('combined legacy/project boundary preserves provenance, independent career and owner-only deferred mapping without retroactive assignment policy',async()=>{
 const db=await legacyExpenseDatabase();try{
 for(const name of ['20261130023630_project_career_access.sql','20261130023712_independent_career_profiles.sql','20261130023814_project_commercial_workspace.sql','20261130031901_project_document_verified_finalize.sql'])await db.exec(readFileSync('supabase/migrations/'+name,'utf8'));
 const ordinary=(await db.query('select to_jsonb(c) v from expense_claim c order by id')).rows;
 const assignments=(await db.query('select to_jsonb(a) v from project_assignment a order by id')).rows;
 // A known historical day before the selected project assignment is not retroactively rejected.
 // A second MONTH row remains unknown and unlinked; neither gets an invented day.
 const records=[{...legacyRecord,usage_date:'2026-02-10',date_precision:'DAY',original_date:'2026-02-10',project_id:secondProjectId}, {...legacyRecord,source_key:'b'.repeat(64),source_row:3}];
 assert.equal((await db.query("select * from project_assignment where employee_id=$1 and project_id=$2 and start_date<='2026-02-10' and end_date>='2026-02-10'",[personId,secondProjectId])).rows.length,0);
 const apply=()=>db.query('select apply_expense_migration($1,$2,$3,$4,$5)',[legacyBatch,'c'.repeat(64),'d'.repeat(64),'TEST combined synthetic only',JSON.stringify(records)]);
 await apply();
 const items=(await db.query<{id:string;project_id:string|null;legacy_source:unknown}>('select id,project_id,legacy_source from expense_item where legacy_source is not null order by id')).rows;
 const unmapped=items.find(i=>i.project_id===null)!;
 await db.query("select link_legacy_expense_project($1,$2,'TEST reviewed mapping')",[unmapped.id,projectId]);
 await asUser(db,'ceo',tx=>tx.query('select archive_project($1,1,true)',[projectId]));
 assert.deepEqual((await db.query('select legacy_source from expense_item where id=$1',[unmapped.id])).rows,[{legacy_source:unmapped.legacy_source}]);
 await asUser(db,'employee',tx=>tx.query('select save_career($1,$2,0)',[randomUUID(),{project_id:projectId,source_kind:'DXT',start_date:'2020-01-01',end_date:'2020-02-01',skills:[]}]));
 assert.deepEqual((await db.query('select to_jsonb(a) v from project_assignment a order by id')).rows,assignments);
 for(const role of ['employee','leader','admin','expense','it'])await asUser(db,role,async tx=>{
  assert.equal((await tx.query('select * from project')).rows.length,0);
  assert.equal((await tx.query('select * from project_assignment')).rows.length,0);
 });
 assert.equal((await asUser(db,'employee',tx=>tx.query('select * from expense_item where legacy_source is not null'))).rows.length,2);
 assert.equal((await asUser(db,'leader',tx=>tx.query('select * from expense_item where legacy_source is not null'))).rows.length,0);
 for(const role of ['admin','expense'])assert.equal((await asUser(db,role,tx=>tx.query('select * from expense_migration_batch'))).rows.length,1);
 for(const role of ['employee','leader','admin','expense','ceo'])await assert.rejects(asUser(db,role,tx=>tx.query("select link_legacy_expense_project($1,$2,'forged')",[unmapped.id,projectId])),{code:'42501'});
 await apply(); // Same source still replays after explicitly audited project mapping.
 await db.query('select rollback_expense_migration($1)',[legacyBatch]);
 assert.equal((await db.query('select * from expense_migration_project_event')).rows.length,1);
 assert.deepEqual((await db.query('select to_jsonb(c) v from expense_claim c order by id')).rows,ordinary);
 assert.equal((await db.query('select * from project where id=$1',[projectId])).rows.length,1);
 }finally{await db.close();}
});
