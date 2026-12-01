/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import {execFileSync} from 'node:child_process';
test('project trusted finalize re-reads bytes and rejects hash, size, type and malformed content before RPC',()=>{
 execFileSync(process.execPath,['--conditions=react-server','--import','tsx','--input-type=module','-e',`
 import assert from 'node:assert/strict';
 import {createHash} from 'node:crypto';
 import {PDFDocument} from 'pdf-lib';
 import {finishVerifiedProjectDocument} from './src/lib/projects/commercial-storage.ts';
 process.env.NEXT_PUBLIC_SUPABASE_URL='http://synthetic.invalid';process.env.SUPABASE_SERVICE_ROLE_KEY='synthetic-service';
 const pdf=await PDFDocument.create();pdf.addPage();const valid=Buffer.from(await pdf.save());
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const doc={id:'30000000-0000-4000-8000-000000000001',storage_path:'synthetic/doc',filename:'test.pdf',mime_type:'application/pdf',byte_size:valid.length,sha256:hash(valid)};
 let stored=valid,finalized=0;
 globalThis.fetch=async(url,options)=>{
  assert.equal(new Headers(options.headers).get('authorization'),'Bearer synthetic-service');
  if(String(url).includes('/storage/v1/object/'))return new Response(stored);
  assert.ok(String(url).endsWith('/rpc/finish_project_document'));
  assert.deepEqual(JSON.parse(options.body),{p_id:doc.id,p_sha256:hash(valid),p_size:valid.length,p_mime:'application/pdf'});finalized++;return new Response('null',{headers:{'Content-Type':'application/json'}});
 };
 await finishVerifiedProjectDocument(doc);assert.equal(finalized,1);
 stored=Buffer.from(valid);stored[stored.length-1]^=1;await assert.rejects(finishVerifiedProjectDocument(doc),/integrity/);
 stored=valid;await assert.rejects(finishVerifiedProjectDocument({...doc,byte_size:valid.length+1}),/integrity/);
 await assert.rejects(finishVerifiedProjectDocument({...doc,mime_type:'image/png'}));
 stored=Buffer.from('%PDF-invalid');await assert.rejects(finishVerifiedProjectDocument({...doc,byte_size:stored.length,sha256:hash(stored)}));
 assert.equal(finalized,1);
 `]);
});
