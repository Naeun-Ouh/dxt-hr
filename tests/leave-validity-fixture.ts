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
