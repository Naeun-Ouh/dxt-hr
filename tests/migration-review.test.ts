/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 [].
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { boundedBody, BODY_LIMIT, previewMigration, SOURCE_LIMIT } from '../src/lib/migration/review';
import {sha256} from '../src/lib/migration/dry-run';
const id='10000000-0000-4000-8000-000000000001';
const bytes=Buffer.from('[]');
const mapping={version:'test',reviewedSourceSha256:sha256(bytes),asOf:'2026-01-01',employees:{a:id},expected:{records:0,assets:0,expenseAmount:0,historyPeriods:0},exclusions:[]};
test('web preview is deterministic and rejects unknown live employee mappings and oversized input',async()=>{
 const run=(source=bytes,m=mapping,name='source.json')=>previewMigration(source,name,JSON.stringify(m),new Set([id]));
 const result=await run();assert.equal(result.applySupported,false);assert.equal(result.reviewStatus,'READY_FOR_REVIEW');assert.deepEqual(await run(),result);
 await assert.rejects(()=>previewMigration(bytes,'source.json',JSON.stringify(mapping),new Set()));
 await assert.rejects(()=>run(Buffer.alloc(SOURCE_LIMIT+1)));await assert.rejects(()=>run(bytes,mapping,'source.csv'));
 assert.equal((await run(bytes,{...mapping,reviewedSourceSha256:'0'.repeat(64)})).reviewStatus,'BLOCKED');
});
test('streaming request cap works without or with forged content-length',async()=>{
 const request=(value:Uint8Array,headers:Record<string,string>={})=>new Request('https://example.test',{method:'POST',body:value.buffer as ArrayBuffer,headers});
 assert.equal((await boundedBody(request(new Uint8Array([1,2])))).length,2);
 await assert.rejects(()=>boundedBody(request(new Uint8Array(BODY_LIMIT+1))));
 await assert.rejects(()=>boundedBody(request(new Uint8Array(BODY_LIMIT+1),{'content-length':'1'})));
 await assert.rejects(()=>boundedBody(request(new Uint8Array([1]),{'content-length':String(BODY_LIMIT+1)})));
});
