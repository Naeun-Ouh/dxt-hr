/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:fs, ./operations-fixture, ./domain-fixture, ./project-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: leaveId, leaveDatabase의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { readFileSync } from 'node:fs';
import { operationsDatabase } from './operations-fixture';
import { asUser,personId } from './domain-fixture';
import { colleagueId,outsideId,leaderId } from './project-fixture';
export const leaveId='b0000000-0000-4000-8000-000000000001',peerLeaveId='b0000000-0000-4000-8000-000000000002',outsideLeaveId='b0000000-0000-4000-8000-000000000003',approvedLeaveId='b0000000-0000-4000-8000-000000000004';
/** leaveDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function leaveDatabase(){
 const db=await operationsDatabase();await db.exec(readFileSync('supabase/migrations/202610060012_basic_leave.sql','utf8'));
 await db.exec("create or replace function public.leave_today() returns date language sql stable as $$select date '2026-10-06'$$");
 for(const id of [personId,colleagueId,outsideId,leaderId])await asUser(db,'admin',tx=>tx.query("select adjust_leave($1,2026,15,'Initial imported entitlement',0)",[id]));
 for(const [id,role,date,unit,reason] of [[leaveId,'employee','2026-10-20','FULL_DAY','OWN-LEAVE-REASON'],[peerLeaveId,'expense','2026-10-21','AM_HALF','PEER-LEAVE-SECRET'],[outsideLeaveId,'it','2026-10-22','FULL_DAY','OUTSIDE-LEAVE-SECRET'],[approvedLeaveId,'expense','2026-10-14','PM_HALF','CALENDAR-PRIVATE-REASON']]){
  await asUser(db,role,tx=>tx.query('select submit_leave($1,$2,$2,$3,$4,$5)',[id,date,unit,reason,'']));
 }
 await asUser(db,'leader',tx=>tx.query("select review_leave($1,'APPROVED','')",[JSON.stringify([{id:approvedLeaveId,version:1}])]));
 return db;
}
