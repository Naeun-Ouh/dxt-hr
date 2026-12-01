/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:child_process, ./operations-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { operationsDatabase,asService,familyId } from './operations-fixture';
import { asUser } from './domain-fixture';

test('active schema rejects mail enqueue/claim even with service credentials and preserves registrations',async()=>{
 const db=await operationsDatabase();try{
  for(const sql of ['select enqueue_company_mail(null,true)','select claim_company_mail(null)']){
   await assert.rejects(asService(db,tx=>tx.query(sql)),/permission denied/);
   for(const role of ['employee','admin','ceo'])await assert.rejects(asUser(db,role,tx=>tx.query(sql)),/permission denied/);
  }
  assert.equal((await db.query('select * from company_mail_delivery')).rows.length,0);
  assert.equal((await db.query<{notification_queued:boolean}>('select notification_queued from family_registration where id=$1',[familyId])).rows[0].notification_queued,false);
  assert.equal((await asUser(db,'ceo',tx=>tx.query('select * from family_registration'))).rows.length,2);
 }finally{await db.close();}
});

test('retired worker and endpoint never touch credentials, network or queues even when configured',()=>{
 const script=`
 import assert from 'node:assert/strict';
 import {runCompanyMail} from './src/lib/operations/mail-server.ts';
 import {GET} from './src/app/api/cron/company-mail/route.ts';
 globalThis.fetch=async()=>{throw new Error('Unexpected network access');};
 for(const configured of [false,true]){
  for(const key of ['GMAIL_CLIENT_ID','GMAIL_CLIENT_SECRET','GMAIL_REFRESH_TOKEN','GMAIL_SENDER','CRON_SECRET','SUPABASE_SERVICE_ROLE_KEY'])
   process.env[key]=configured?'synthetic-credential': '';
  assert.deepEqual(await runCompanyMail(),{sent:0,uncertain:0,configured:false,disabled:true});
  assert.equal((await runCompanyMail('a3000000-0000-4000-8000-000000000001')).disabled,true);
  const response=await GET();assert.equal(response.status,410);assert.equal((await response.json()).disabled,true);
 }`;
 execFileSync(process.execPath,['--conditions=react-server','--import','tsx','--input-type=module','-e',script]);
 assert.equal(JSON.parse(readFileSync('vercel.json','utf8')).crons,undefined);
});
