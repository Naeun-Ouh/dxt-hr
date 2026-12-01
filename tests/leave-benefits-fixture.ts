/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {readFileSync} from 'node:fs';
import {leaveDatabase} from './leave-fixture';
import {confirmSyntheticLeaveValidity} from './leave-validity-fixture';
export const benefitMigration='supabase/migrations/20261126045159_leave_benefit_review_apply.sql';
/** benefitDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function benefitDatabase(){const db=await leaveDatabase();for(const file of ['20261124221310_leave_holiday_calendar.sql','20261125132957_leave_sources_and_birthday.sql','20261125235641_leave_validity_review.sql','20261125133312_carryover_review.sql','20261125133519_weekend_work_evidence.sql'])await db.exec(readFileSync('supabase/migrations/'+file,'utf8'));await confirmSyntheticLeaveValidity(db);await db.exec(readFileSync(benefitMigration,'utf8'));return db;}
