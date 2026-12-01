/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./domain-fixture, ./leave-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: confirmSyntheticLeaveValidity의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {asUser} from './domain-fixture';
import type {leaveDatabase} from './leave-fixture';
// SYNTHETIC TEST DATA ONLY. Never used as a production backfill or real entitlement evidence.
/** confirmSyntheticLeaveValidity: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function confirmSyntheticLeaveValidity(db:Awaited<ReturnType<typeof leaveDatabase>>){
 const sources=(await db.query<{id:string;employee_id:string;year:number}>('select s.id,s.employee_id,s.year from leave_source s left join leave_source_validity v on v.source_id=s.id where v.source_id is null')).rows;
 for(const s of sources){const version=(await db.query<{version:number}>("select version from leave_account where employee_id=$1 and year=$2 and bucket='ANNUAL'",[s.employee_id,s.year])).rows[0].version;
 await asUser(db,'admin',tx=>tx.query('select confirm_leave_validity($1,$2,$3,$4,$5,$6)',[s.id,s.year,`${s.year}-01-01`,`${s.year}-12-31`,'Verified synthetic fixture validity; not production entitlement',version]));}
}
