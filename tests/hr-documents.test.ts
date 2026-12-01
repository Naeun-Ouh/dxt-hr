/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 비공개 인사서류.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, pdf-lib, sharp, ./contracts-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 비공개 인사서류: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PDFDocument} from 'pdf-lib';
import sharp from 'sharp';
import {contractsDatabase} from './contracts-fixture';
import {asUser,personId} from './domain-fixture';
import {asService} from './operations-fixture';
import {colleagueId} from './project-fixture';
import {validateDocument} from '../src/lib/hr-documents/validation';
/** setup: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function setup(){const db=await contractsDatabase();await db.exec(readFileSync('supabase/migrations/20261124134708_employee_hr_documents.sql','utf8'));await db.exec(readFileSync('supabase/migrations/20261124220933_hr_document_v1_transport_limit.sql','utf8'));return db;}
/** reserve: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function reserve(db:Awaited<ReturnType<typeof setup>>,employee=personId,type='RESUME',role='designated'){
 const r=await asUser(db,role,tx=>tx.query<{id:string}>("select reserve_hr_document($1,$2,'synthetic.pdf','application/pdf',20,repeat('a',64),null,null) id",[employee,type]));
 const id=r.rows[0].id;
 await db.query("insert into storage.objects(bucket_id,name,metadata) values('employee-hr-documents',$1,'{\"size\":20,\"mimetype\":\"application/pdf\"}')",[employee+'/'+id]);
 await asService(db,tx=>tx.query('select finish_hr_document($1)',[id]));return id;
}
test('HR documents scope: own allowed files, private HR only management, cross-user and team denied',async()=>{const db=await setup();try{
 const a=await reserve(db),b=await reserve(db,colleagueId),other=await reserve(db,personId,'OTHER_HR');
 assert.equal((await asUser(db,'employee',tx=>tx.query('select id from employee_hr_document'))).rows.length,1);
 for(const role of ['employee','leader','admin','it','division','expense']){
  const target=role==='expense'?a:b;
  assert.equal((await asUser(db,role,tx=>tx.query('select id from employee_hr_document where id=$1',[target]))).rows.length,0);
  await assert.rejects(()=>asUser(db,role,tx=>tx.query("select access_hr_document($1,'DOWNLOAD')",[target])));
  await assert.rejects(()=>asUser(db,role,tx=>tx.query('select archive_hr_document($1)',[a])));
  await assert.rejects(()=>reserve(db,personId,'RESUME',role));
  await assert.rejects(()=>asUser(db,role,tx=>tx.query('select finish_hr_document($1)',[a])));
 }
 await assert.rejects(()=>asUser(db,'employee',tx=>tx.query("select access_hr_document($1,'VIEW')",[other])));
 for(const role of ['ceo','designated'])assert.equal((await asUser(db,role,tx=>tx.query('select id from employee_hr_document'))).rows.length,3);
 await asUser(db,'employee',tx=>tx.query("select access_hr_document($1,'DOWNLOAD')",[a]));
 await asUser(db,'ceo',tx=>tx.query("select access_hr_document($1,'VIEW')",[a]));
 assert.deepEqual((await db.query<{action:string}>('select action from employee_hr_document_event where document_id=$1 order by occurred_at',[a])).rows.map(r=>r.action),['UPLOAD','DOWNLOAD','VIEW']);
}finally{await db.close();}});
test('HR document versions, archive, immutable paths/history and private Storage deny bypasses',async()=>{const db=await setup();try{
 const a=await reserve(db),b=await reserve(db);
 await asUser(db,'ceo',tx=>tx.query('select archive_hr_document($1)',[a]));
 await asUser(db,'ceo',tx=>tx.query('select archive_hr_document($1)',[a]));
 assert.equal((await db.query("select * from employee_hr_document_event where action='ARCHIVE'")).rows.length,1);
 assert.deepEqual((await asUser(db,'employee',tx=>tx.query('select id from employee_hr_document'))).rows,[{id:b}]);
 await assert.rejects(()=>asUser(db,'employee',tx=>tx.query("select access_hr_document($1,'VIEW')",[a])));
 await asUser(db,'designated',tx=>tx.query("select access_hr_document($1,'DOWNLOAD')",[a]));
 assert.equal((await db.query('select version from employee_hr_document order by version')).rows.length,2);
 for(const role of ['employee','leader','admin','designated','ceo']){
  assert.equal((await asUser(db,role,tx=>tx.query("select * from storage.objects where bucket_id='employee-hr-documents'"))).rows.length,0);
  await assert.rejects(()=>asUser(db,role,tx=>tx.query("insert into storage.objects(bucket_id,name) values('employee-hr-documents','forged')")));
  await assert.rejects(()=>asUser(db,role,tx=>tx.query('update employee_hr_document set employee_id=$1 where id=$2',[colleagueId,b])));
 }
 await assert.rejects(()=>db.query("update employee_hr_document set storage_path='forged' where id=$1",[a]));
 await assert.rejects(()=>db.query('delete from employee_hr_document where id=$1',[a]));
 await assert.rejects(()=>db.query('delete from employee_hr_document_event'));
 await assert.rejects(()=>db.transaction(async tx=>{await tx.exec('set local role anon');await tx.query('select finish_hr_document($1)',[b]);}));
 assert.equal((await db.query<{public:boolean}>("select public from storage.buckets where id='employee-hr-documents'")).rows[0].public,false);
}finally{await db.close();}});
test('HR upload validates filename, MIME, signature, actual decode and size',async()=>{
 const pdf=await PDFDocument.create();pdf.addPage();const bytes=Buffer.from(await pdf.save());
 assert.equal((await validateDocument(new File([bytes],'resume.pdf',{type:'application/pdf'}))).hash.length,64);
 for(const type of ['png','jpeg'] as const){const image=await sharp({create:{width:2,height:2,channels:3,background:'#fff'}})[type]().toBuffer();await validateDocument(new File([image],`bank.${type}`,{type:`image/${type}`}));}
 for(const file of [new File([bytes],'../resume.pdf',{type:'application/pdf'}),new File([bytes],'resume.png',{type:'image/png'}),new File(['%PDF- bad'],'resume.pdf',{type:'application/pdf'}),new File([Buffer.alloc(10485761)],'big.pdf',{type:'application/pdf'}),new File(['<svg/>'],'x.jpg',{type:'image/jpeg'})])await assert.rejects(()=>validateDocument(file));
});
test('unpublished files stay hidden; finish requires a stored validated object and anon cannot mutate',async()=>{const db=await setup();try{
 const row=await asUser(db,'ceo',tx=>tx.query<{id:string}>("select reserve_hr_document($1,'BANKBOOK_COPY','bank.pdf','application/pdf',20,repeat('b',64),null,null) id",[personId]));const id=row.rows[0].id;
 for(const role of ['employee','ceo','designated'])assert.equal((await asUser(db,role,tx=>tx.query('select id from employee_hr_document where id=$1',[id]))).rows.length,0);
 await assert.rejects(()=>asService(db,tx=>tx.query('select finish_hr_document($1)',[id])));
 await db.query("insert into storage.objects(bucket_id,name,metadata) values('employee-hr-documents',$1,'{\"size\":19,\"mimetype\":\"application/pdf\"}')",[personId+'/'+id]);
 await assert.rejects(()=>asService(db,tx=>tx.query('select finish_hr_document($1)',[id])));
 for(const sql of ["select reserve_hr_document($1,'RESUME','x.pdf','application/pdf',20,repeat('a',64),null,null)","select access_hr_document($1,'DOWNLOAD')",'select archive_hr_document($1)'])await assert.rejects(()=>db.transaction(async tx=>{await tx.exec('set local role anon');await tx.query(sql,[id]);}));
 for(const role of ['employee','leader','ceo']){
  const before=(await db.query('select * from storage.objects where name=$1',[personId+'/'+id])).rows;
  await asUser(db,role,async tx=>{await tx.query('update storage.objects set name=$1 where name=$2',['forged',personId+'/'+id]);await tx.query('delete from storage.objects where name=$1',[personId+'/'+id]);}).catch(()=>{});
  assert.deepEqual((await db.query('select * from storage.objects where name=$1',[personId+'/'+id])).rows,before);
 }
}finally{await db.close();}});
test('v1 4 MiB boundary preserves exact PDF bytes and rejects valid 5/10 MiB files before decoding',async()=>{
 const {syntheticHrPdf}=await import('./hr-document-boundary-fixture');
 const max=4*1024*1024,bytes=await syntheticHrPdf(max);
 const valid=await validateDocument(new File([bytes],'synthetic-boundary.pdf',{type:'application/pdf'}));assert.deepEqual(valid.bytes,bytes);
 for(const size of [max+1,5*1024*1024,10*1024*1024])await assert.rejects(()=>syntheticHrPdf(size).then(b=>validateDocument(new File([b],'synthetic-oversize.pdf',{type:'application/pdf'}))),/4 MiB/);
 const db=await setup();try{
  assert.equal((await db.query<{file_size_limit:number}>("select file_size_limit from storage.buckets where id='employee-hr-documents'")).rows[0].file_size_limit,max);
  for(const size of [max+1,5*1024*1024,10*1024*1024])await assert.rejects(()=>asUser(db,'ceo',tx=>tx.query("select reserve_hr_document($1,'RESUME','size.pdf','application/pdf',$2,repeat('a',64),null,null)",[personId,size])));
  await asUser(db,'ceo',tx=>tx.query("select reserve_hr_document($1,'RESUME','boundary.pdf','application/pdf',$2,repeat('a',64),null,null)",[personId,max]));
 }finally{await db.close();}
});
