/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs/promises, node:os, node:path, node:child_process.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const exec=promisify(execFile),script=resolve('scripts/expense-migration.ts'),loader=createRequire(__filename).resolve('tsx');
test('CLI report cannot enter actual repository when launched from outside it',async()=>{
 const out=resolve('tests/blocked-migration-report-'+process.pid+'.json');
 try{
  await assert.rejects(exec(process.execPath,['--import',loader,script,'dry-run','--source','/missing-test-source.xlsx','--out',out],{cwd:tmpdir()}));
  await assert.rejects(access(out));
 }finally{await rm(out,{force:true});}
});
test('CLI strips inherited libpq routing and credential settings and disables password prompts',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'legacy-cli-'));
 try{
  const fake=join(dir,'fake-psql'),capture=join(dir,'env.json');
  await writeFile(fake,`#!${process.execPath}\nconst fs=require('node:fs');let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>{fs.writeFileSync(process.env.TEST_CAPTURE,JSON.stringify({env:Object.fromEntries(Object.entries(process.env).filter(([k])=>k.startsWith('PG'))),args:process.argv}));process.stdout.write(s.includes('shobj_description')?'DXT_DISPOSABLE_LEGACY_TEST_ONLY':'{"matches":true}');});`,{mode:0o700});
  await exec(process.execPath,['--import',loader,script,'verify','--batch','11111111-1111-4111-8111-111111114601','--out',join(dir,'verify.json')],{cwd:dir,env:{...process.env,DXT_PSQL:fake,TEST_CAPTURE:capture,DXT_LEGACY_DATABASE_URL:'postgresql://test@localhost:55449/dxt_legacy_test',PGHOSTADDR:'203.0.113.5',PGSERVICE:'wrong-service',PGPASSFILE:'/wrong-file',PGDATABASE:'wrong-db'}});
  const result=JSON.parse(await readFile(capture,'utf8'));assert.equal(result.env.PGHOST,'127.0.0.1');assert.equal(result.env.PGHOSTADDR,'127.0.0.1');assert.equal(result.env.PGDATABASE,'dxt_legacy_test');assert.equal(result.env.PGSERVICE,undefined);assert.equal(result.env.PGPASSFILE,undefined);assert.ok(result.args.includes('-w'));
 }finally{await rm(dir,{recursive:true,force:true});}
});
