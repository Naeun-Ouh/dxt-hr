/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: source-documentation.test.ts의 실행·검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:child_process, node:crypto.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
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
