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
