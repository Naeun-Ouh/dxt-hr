/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 sharp, pdf-lib, ../src/lib/certificates/pdf, ../src/lib/certificates/types, node:test, node:assert/strict.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 기존 퇴사 원본과 증명서 발급 경계를 합성 데이터로 검증한다. 퇴사 계정을 복구하지 않는다. */
import sharp from 'sharp';import {PDFDocument} from 'pdf-lib';import {certificatePdf} from '../src/lib/certificates/pdf';import type {Certificate} from '../src/lib/certificates/types';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';import {contractsDatabase} from './contracts-fixture';import {asUser,personId} from './domain-fixture';
test('retirement certificate uses verified offboarding date, blocks peers, snapshots and preserves prior certificates',async()=>{
 const db=await contractsDatabase();try{
 for(const f of ['20261124220945_employment_certificates.sql','20261201131138_retirement_certificates.sql'])await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
 const id=randomUUID(),args=[id,personId,'TEST 제출',''],sql='select request_retirement_certificate($1,$2,$3,$4)';
 for(const role of ['employee','leader','expense','it','inactive'])await assert.rejects(asUser(db,role,tx=>tx.query(sql,args)),{code:'42501'});
 await assert.rejects(asUser(db,'admin',tx=>tx.query(sql,args)),/RETIREMENT_NOT_VERIFIED/);
 await db.query("insert into operation_case(id,kind,employee_id,resignation_date) values($1,'offboarding',$2,'2026-01-31')",[randomUUID(),personId]);await db.query("update employee set employment_status='INACTIVE' where id=$1",[personId]);
 await asUser(db,'admin',tx=>tx.query(sql,args));await asUser(db,'admin',tx=>tx.query(sql,args));assert.equal((await db.query('select * from hr_certificate_event')).rows.length,1);
 const seal=randomUUID();await asUser(db,'admin',tx=>tx.query('select reserve_company_seal($1,$2,$3,$4)',[seal,'TEST','TEST 대표','a'.repeat(64)]));await db.query("insert into storage.objects(bucket_id,name) values('company-seals',$1)",[seal+'/seal.png']);await asUser(db,'admin',tx=>tx.query('select activate_company_seal($1,null)',[seal]));
 await asUser(db,'admin',tx=>tx.query("select review_hr_certificate($1,'APPROVED','')",[id]));const c=(await db.query<{snapshot:Record<string,string>}>('select snapshot from hr_certificate where id=$1',[id])).rows[0];assert.equal(c.snapshot.resignation_date,'2026-01-31');assert.equal(c.snapshot.certificate_type,'RETIREMENT');
 const record=(await db.query<Certificate>('select * from hr_certificate where id=$1',[id])).rows[0];const stamp=await sharp({create:{width:20,height:20,channels:4,background:'#a00000'}}).png().toBuffer();const pdf=await certificatePdf(record,stamp);assert.equal((await PDFDocument.load(pdf)).getTitle(),'DXT 퇴직증명서');
 await db.query("update operation_case set resignation_date='2026-02-01' where employee_id=$1",[personId]);assert.deepEqual((await db.query('select snapshot from hr_certificate where id=$1',[id])).rows[0],{snapshot:c.snapshot});
 await assert.rejects(db.query("update hr_certificate set certificate_type='EMPLOYMENT' where id=$1",[id]));assert.equal((await asUser(db,'employee',tx=>tx.query('select * from hr_certificate'))).rows.length,0);
 }finally{await db.close();}
});
