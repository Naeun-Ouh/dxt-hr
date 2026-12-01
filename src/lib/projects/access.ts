/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { can, type Principal } from '../permissions';
import type { Employee } from '../employees/types';
type ScopeEmployee = Pick<Employee, 'id' | 'department_id'>;
// Mirrors can_read_career RLS. Project management never implies career read scope.
/** canReadCareerFor: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function canReadCareerFor(principal: Principal, self: ScopeEmployee | undefined, target: ScopeEmployee) {
 return Boolean(can(principal,'EMPLOYEE_ACCESS') && (self?.id === target.id || can(principal,'CAREER_PROFILE_READ')));
}
