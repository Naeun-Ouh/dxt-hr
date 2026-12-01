/**
 * [업무 안내 · Issue #67]
 * 공식 투입 근거에 따른 이월 대상 검토: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {requireCapability} from '../auth/access';
import {readRows} from '../operations/data';
import {leaveRpc} from '../leave/data';
import type {CarryoverCase,CarryoverEvidence,CarryoverReview} from './types';
/** carryoverWorkspace: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function carryoverWorkspace(admin=false){
 await requireCapability(admin?'LEAVE_MANAGE':'EMPLOYEE_ACCESS');
 const [cases,evidence,reviews,people,today]=await Promise.all([
  leaveRpc<CarryoverCase[]>('carryover_cases',{p_manage:admin}),
  admin?leaveRpc<CarryoverEvidence[]>('carryover_evidence'):Promise.resolve([]),
  admin?leaveRpc<CarryoverReview[]>('carryover_reviews'):Promise.resolve([]),
  admin?readRows<{id:string;name:string;company_email:string}>('employee','id,name,company_email'):Promise.resolve([]),
  leaveRpc<string>('leave_today'),
 ]);
 return {cases,evidence,reviews,people,today};
}
