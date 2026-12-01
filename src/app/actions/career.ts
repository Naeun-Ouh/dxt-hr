/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient} from '@/lib/employees/data';
import {isUuid} from '@/lib/employees/validation';
/** saveCareerWorkspace: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function saveCareerWorkspace(kind:'rows'|'profile'|'confirm'|'all',payload:string,version=0){
 await requireCapability('EMPLOYEE_ACCESS');
 try{if(payload.length>500000||!Number.isInteger(version)||version<0)throw new Error();const db=await employeeClient();let result;
 if(kind==='all'){const value=JSON.parse(payload);result=await db.rpc('save_career_workspace',{p_profile:value.profile,p_profile_version:version,p_rows:value.rows});}
 else if(kind==='rows'){const rows=JSON.parse(payload);if(!Array.isArray(rows)||!rows.length||rows.length>100)throw new Error();result=await db.rpc('save_career_batch',{p_rows:rows});}
 else if(kind==='profile')result=await db.rpc('save_career_profile',{p_values:JSON.parse(payload),p_expected_version:version});
 else if(kind==='confirm')result=await db.rpc('confirm_career_profile',{p_expected_version:version});else throw new Error();
 if(result.error)throw result.error;revalidatePath('/career');revalidatePath('/admin/career');return {ok:true};
 }catch{return {error:'저장하지 못했습니다. 본인 권한·필수 입력·검토 필요 항목을 확인하고, 다른 변경이 있었다면 새로고침해 주세요.'};}
}
/** requestCareerUpdate: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function requestCareerUpdate(employeeId:string){await requireCapability('CAREER_PROFILE_MANAGE');await requireCapability('CAREER_PROFILE_READ');if(!isUuid(employeeId))return {error:'직원을 확인해 주세요.'};const {error}=await(await employeeClient()).rpc('request_career_update',{p_employee:employeeId});if(error)return {error:'업데이트 요청을 기록하지 못했습니다.'};revalidatePath('/admin/career');revalidatePath('/career');return {ok:true};}
