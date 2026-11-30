import 'server-only';
import {requireCapability} from '../auth/access';
import {readRows} from '../operations/data';
import {leaveRpc} from '../leave/data';
import type {CarryoverCase,CarryoverEvidence,CarryoverReview} from './types';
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
