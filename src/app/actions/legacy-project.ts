'use server';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient} from '@/lib/employees/data';
import {isUuid} from '@/lib/employees/validation';
export async function reviewLegacyProject(itemId:string,projectId:string,expected:string|null,reason:string){
 await requireCapability('PROJECT_MANAGE');
 if(!isUuid(itemId)||!isUuid(projectId)||(expected!==null&&!isUuid(expected))||typeof reason!=='string'||!reason.trim()||reason.length>2000)return {error:'프로젝트와 정정 근거를 확인해 주세요.'};
 const {error}=await(await employeeClient()).rpc('review_legacy_expense_project',{p_item:itemId,p_project:projectId,p_expected:expected,p_reason:reason.trim()});
 if(error)return {error:'저장하지 못했습니다. 기존 연결·원본 검토 상태와 권한을 확인하고 새로고침해 주세요.'};
 revalidatePath('/admin/expenses','layout');revalidatePath('/expenses','layout');return {ok:true};
}
