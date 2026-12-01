/** [업무 안내 · Issue #67]
 * 직접 관리 소스의 한국어 안내 누락과 SQL 원본 설명의 체크섬 불일치를 검출한다.
 * 소스 주석이 권한·정책 검증을 대체하지 않으며 기존 migration 변경은 허용하지 않는다.
 */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
test('maintained source has Korean guidance and every SQL migration matches its preserved documentation checksum',()=>{
 const files=execFileSync('git',['ls-files'],{encoding:'utf8'}).trim().split('\n');const guide=readFileSync('docs/SQL_MIGRATION_GUIDE.md','utf8');
 for(const file of files.filter(f=>/\.(tsx?|mjs|js|py|sh|sql|css|ya?ml|toml)$/.test(f))){
  if(file==='next-env.d.ts')continue;
  const source=readFileSync(file,'utf8');
  if(file.startsWith('supabase/migrations/')){assert.ok(guide.includes(file),file);assert.ok(guide.includes(createHash('sha256').update(source).digest('hex')),file);}
  else assert.match(source.slice(0,1500),/[가-힣]/,file);
 }
});
