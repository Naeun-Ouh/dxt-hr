/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, ./contracts-fixture, ./domain-fixture.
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
import {readFileSync} from 'node:fs';
import {contractsDatabase} from './contracts-fixture';
import {asUser,personId} from './domain-fixture';

test('merged HR documents, certificates and holidays preserve independent authorization scopes',async()=>{
 const db=await contractsDatabase();
 try{
  for(const file of ['20261124134708_employee_hr_documents.sql','20261124220933_hr_document_v1_transport_limit.sql','20261124220945_employment_certificates.sql','20261124221310_leave_holiday_calendar.sql'])await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
  for(const [role,expected] of [['admin',[true,true,false]],['ceo',[true,true,true]],['designated',[true,true,true]],['employee',[false,false,false]],['leader',[false,false,false]],['expense',[false,false,false]],['it',[false,false,false]],['division',[false,false,false]]] as const){
   const result=await asUser(db,role,tx=>tx.query<{certificate:boolean;holiday:boolean;private:boolean}>("select has_app_capability('HR_CERTIFICATE_MANAGE') certificate,has_app_capability('HOLIDAY_MANAGE') holiday,has_app_capability('PRIVATE_HR_ACCESS') private"));
   assert.deepEqual(Object.values(result.rows[0]),[...expected],role);
   if(!expected[2])await assert.rejects(asUser(db,role,tx=>tx.query("select reserve_hr_document($1,'RESUME','synthetic.pdf','application/pdf',100,$2,null,null)",[personId,'a'.repeat(64)])));
  }
  const buckets=await db.query<{id:string;public:boolean;file_size_limit:number}>("select id,public,file_size_limit from storage.buckets where id in ('employee-hr-documents','hr-certificates','company-seals')");
  assert.equal(buckets.rows.length,3);assert.ok(buckets.rows.every(bucket=>!bucket.public));
  assert.equal(buckets.rows.find(bucket=>bucket.id==='employee-hr-documents')?.file_size_limit,4194304);
  for(const role of ['anon','authenticated']){
   const privileges=await db.query<{documents:boolean;certificates:boolean}>("select has_function_privilege($1,'public.finish_hr_document(uuid)','EXECUTE') documents,has_function_privilege($1,'public.finish_hr_certificate(uuid,text,text)','EXECUTE') certificates",[role]);
   assert.deepEqual(privileges.rows[0],{documents:false,certificates:false});
  }
 }finally{await db.close();}
});
