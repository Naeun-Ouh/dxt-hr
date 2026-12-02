/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원이 작성하는 개인 경력과 프로필.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 save_career_workspace, save_career_batch, save_career_profile, confirm_career_profile, request_career_update.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: saveCareerWorkspace, requestCareerUpdate의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient} from '@/lib/employees/data';
import {validateCareerPayload} from '@/lib/career/validation';
import {isUuid} from '@/lib/employees/validation';
/** saveCareerWorkspace: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function saveCareerWorkspace(kind:'rows'|'profile'|'confirm'|'all',payload:string,version=0){
 await requireCapability('EMPLOYEE_ACCESS');
 try{if(payload.length>500000||!Number.isInteger(version)||version<0)throw new Error();const parsed=JSON.parse(payload);if(kind!=='confirm')validateCareerPayload(kind,parsed);const db=await employeeClient();let result;
 if(kind==='all'){const value=JSON.parse(payload);result=await db.rpc('save_career_workspace',{p_profile:value.profile,p_profile_version:version,p_rows:value.rows});}
 else if(kind==='rows'){const rows=JSON.parse(payload);if(!Array.isArray(rows)||!rows.length||rows.length>100)throw new Error();result=await db.rpc('save_career_batch',{p_rows:rows});}
 else if(kind==='profile')result=await db.rpc('save_career_profile',{p_values:JSON.parse(payload),p_expected_version:version});
 else if(kind==='confirm')result=await db.rpc('confirm_career_profile',{p_expected_version:version});else throw new Error();
 if(result.error)throw result.error;revalidatePath('/career');revalidatePath('/admin/career');return {ok:true};
 }catch{return {error:'저장하지 못했습니다. 본인 권한·필수 입력·검토 필요 항목을 확인하고, 다른 변경이 있었다면 새로고침해 주세요.'};}
}
/** requestCareerUpdate: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function requestCareerUpdate(employeeId:string){await requireCapability('CAREER_PROFILE_MANAGE');await requireCapability('CAREER_PROFILE_READ');if(!isUuid(employeeId))return {error:'직원을 확인해 주세요.'};const {error}=await(await employeeClient()).rpc('request_career_update',{p_employee:employeeId});if(error)return {error:'업데이트 요청을 기록하지 못했습니다.'};revalidatePath('/admin/career');revalidatePath('/career');return {ok:true};}

/** 본인 경력의 보관 처리. 삭제 요청에도 원본 행/공식 Assignment는 유지하며 DB가 소유권·버전을 검사한다. */
export async function archiveCareer(id:string,version:number){
 await requireCapability('EMPLOYEE_ACCESS');if(!isUuid(id)||!Number.isInteger(version)||version<1)return {error:'경력을 다시 확인하세요.'};
 const {error}=await(await employeeClient()).rpc('archive_own_career',{p_id:id,p_version:version});if(error)return {error:'보관하지 못했습니다. 권한과 최신 버전을 확인하세요.'};
 revalidatePath('/career');revalidatePath('/admin/career');return {ok:true};
}
