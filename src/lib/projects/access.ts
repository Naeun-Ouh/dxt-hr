import { can, type Principal } from '../permissions';
import type { Employee } from '../employees/types';
type ScopeEmployee = Pick<Employee, 'id' | 'department_id'>;
// Mirrors can_read_career RLS. Project management never implies career read scope.
export function canReadCareerFor(principal: Principal, self: ScopeEmployee | undefined, target: ScopeEmployee) {
 return Boolean(can(principal,'EMPLOYEE_ACCESS') && (self?.id === target.id || can(principal,'CAREER_PROFILE_READ')));
}
