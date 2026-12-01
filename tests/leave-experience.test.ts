/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, ../src/lib/leave/experience, ../src/lib/leave/types.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test} from 'node:test';import assert from 'node:assert/strict';
import {balanceExperience,requestExperience,annualGrantEvidence} from '../src/lib/leave/experience';
import type {Source,LeaveRequest,Ledger} from '../src/lib/leave/types';
/** source: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
const source=(bucket:Source['bucket'],balance:number,extra:Partial<Source>={}):Source=>({id:bucket,year:2026,bucket,balance,usable_balance:balance,validity_confirmed:true,valid_from:'2026-01-01',valid_until:'2026-12-31',receiving_year:2026,note:'synthetic',version:1,...extra});
test('balances separate pending birthday, unknown and unconfirmed entitlements',()=>{
 const sources=[source('ANNUAL',5),source('CARRYOVER',2,{validity_confirmed:false,valid_from:null,valid_until:null})];
 const rows=[{status:'PENDING',kind:'ANNUAL',days:2},{status:'PENDING',kind:'BIRTHDAY',days:0.5},{status:'REJECTED',kind:'ANNUAL',days:99}] as LeaveRequest[];
 const view=balanceExperience(sources,rows,'2026-11-26');assert.equal(view.available,5);assert.equal(view.estimated,3);assert.equal(view.unknown,2);assert.equal(view.birthdayPending,0.5);assert.equal(view.expiring,5);assert.equal(view.buckets.CARRYOVER.known,false);assert.equal(view.buckets.SUBSTITUTE.known,false);
});
test('date preview excludes weekends and holiday and preserves allocation order without mutations',()=>{
 const sources=[source('ANNUAL',5),source('CARRYOVER',1),source('SUBSTITUTE',0.5)];const before=JSON.stringify(sources);
 const view=requestExperience('2026-12-24','2026-12-28','FULL_DAY',sources,['2026-12-25']);assert.equal(view.days,2);assert.equal(view.weekends.length,2);assert.deepEqual(view.excluded,['2026-12-25']);assert.deepEqual(view.allocation.map(a=>a.taken),[0.5,1,0.5]);assert.equal(JSON.stringify(sources),before);
});
test('cross-year dates remain visible for splitting; validity boundary never silently allocates',()=>{
 const sources=[source('ANNUAL',5)];const cross=requestExperience('2026-12-31','2027-01-04','FULL_DAY',sources,['2027-01-01']);assert.equal(cross.crossYear,true);assert.deepEqual(cross.workDates,['2026-12-31','2027-01-04']);assert.equal(cross.days,0);
 assert.equal(requestExperience('2026-12-30','2026-12-31','FULL_DAY',[source('ANNUAL',5,{valid_until:'2026-12-30'})],[]).split,true);
 assert.equal(requestExperience('2026-12-30','2026-12-30','AM_HALF',sources,[]).days,0.5);
 assert.equal(requestExperience('','2026-12-31','FULL_DAY',sources,[]).workDates.length,0);
});

test('grant evidence separates positive and negative adjustments from usage and legacy opening balances',()=>{
 const rows=[{year:2026,bucket:'ANNUAL',source_id:'new',event_type:'ADJUSTMENT',amount_delta:15},{year:2026,bucket:'ANNUAL',source_id:'new',event_type:'ADJUSTMENT',amount_delta:-2},{year:2026,bucket:'ANNUAL',source_id:'new',event_type:'DEDUCTION',amount_delta:-3},{year:2026,bucket:'ANNUAL',source_id:'old',event_type:'ADJUSTMENT',amount_delta:99},{year:2026,bucket:'SUBSTITUTE',source_id:'new',event_type:'ADJUSTMENT',amount_delta:5}] as Ledger[];
 const result=annualGrantEvidence(rows,[{id:'new',legacy:false},{id:'old',legacy:true}],2026);assert.equal(result.positive,15);assert.equal(result.negative,2);assert.equal(result.used,3);assert.equal(result.legacyUnverified,true);
 assert.equal(annualGrantEvidence([],[],2026).hasEvidence,false);assert.equal(annualGrantEvidence([],[{id:'old',legacy:true}],2026).legacyUnverified,true);
});
