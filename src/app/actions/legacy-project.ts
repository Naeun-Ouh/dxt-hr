/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient} from '@/lib/employees/data';
import {isUuid} from '@/lib/employees/validation';
/** reviewLegacyProject: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function reviewLegacyProject(itemId:string,projectId:string,expected:string|null,reason:string){
 await requireCapability('PROJECT_MANAGE');
 if(!isUuid(itemId)||!isUuid(projectId)||(expected!==null&&!isUuid(expected))||typeof reason!=='string'||!reason.trim()||reason.length>2000)return {error:'프로젝트와 정정 근거를 확인해 주세요.'};
 const {error}=await(await employeeClient()).rpc('review_legacy_expense_project',{p_item:itemId,p_project:projectId,p_expected:expected,p_reason:reason.trim()});
 if(error)return {error:'저장하지 못했습니다. 기존 연결·원본 검토 상태와 권한을 확인하고 새로고침해 주세요.'};
 revalidatePath('/admin/expenses','layout');revalidatePath('/expenses','layout');return {ok:true};
}
