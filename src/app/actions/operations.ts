/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 입퇴사·공지·경조사 운영.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 resignation-letters.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: startOperation, saveTask, saveCase, revealResignation, saveResignationReason, uploadResignation, saveAnnouncement, saveFamily의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 입퇴사·공지·경조사 운영: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import { randomUUID } from 'node:crypto';
import { redirect,notFound } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireCapability } from '@/lib/auth/access';
import { employeeClient } from '@/lib/employees/data';
import { isUuid,versionFrom,ValidationError } from '@/lib/employees/validation';
import { encryptHr,decryptHr } from '@/lib/employees/crypto-server';
import { field,uuid,dateInput,taskInput,familyInput,templateInput } from '@/lib/operations/validation';
import { operationCapability,type OperationKind } from '@/lib/operations/types';
import type { FormState } from '@/lib/employees/types';
/** assertId: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function assertId(id:string){if(!isUuid(id))notFound();}
/** assertKind: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function assertKind(kind:string):asserts kind is OperationKind{if(kind!=='onboarding'&&kind!=='offboarding')notFound();}
/** failure: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function failure(error:unknown):FormState{if(error instanceof ValidationError)return {error:error.message,fields:error.fields};if(error&&typeof error==='object'&&'code' in error&&error.code==='40001')return {error:'다른 사용자가 변경했습니다. 새로고침 후 다시 시도해 주세요.'};return {error:'저장하지 못했습니다. 필수 항목과 처리 상태를 확인하고 새로고침 후 다시 시도해 주세요.'};}
/** rpc: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function rpc(name:string,args:Record<string,unknown>){const {data,error}=await(await employeeClient()).rpc(name,args);if(error)throw error;return data;}
/** startOperation: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function startOperation(kind:OperationKind,_state:FormState,form:FormData):Promise<FormState>{assertKind(kind);await requireCapability(operationCapability(kind));const id=randomUUID();try{await rpc('start_operation',{p_id:id,p_kind:kind,p_employee:uuid(form,'employee_id'),p_date:kind==='offboarding'?dateInput(form,'resignation_date'):null});}catch(error){return failure(error);}revalidatePath('/admin/'+kind);redirect(`/admin/${kind}/${id}?saved=1`);}
/** saveTask: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveTask(kind:OperationKind,caseId:string,id:string,_state:FormState,form:FormData):Promise<FormState>{assertKind(kind);await requireCapability(operationCapability(kind));assertId(id);assertId(caseId);try{await rpc('save_operation_task',{p_id:id,...taskInput(form),p_version:versionFrom(form)});}catch(error){return failure(error);}revalidatePath(`/admin/${kind}/${caseId}`);redirect(`/admin/${kind}/${caseId}?saved=1`);}
/** saveCase: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveCase(kind:OperationKind,id:string,_state:FormState,form:FormData):Promise<FormState>{assertKind(kind);await requireCapability(operationCapability(kind));assertId(id);try{await rpc('save_operation_case',{p_id:id,p_date:kind==='offboarding'?dateInput(form,'resignation_date'):null,p_leave:form.get('unused_leave_checked')==='on',p_complete:form.get('complete')==='yes',p_version:versionFrom(form)});}catch(error){return failure(error);}revalidatePath('/admin/'+kind);revalidatePath('/people');revalidatePath('/admin/assets');redirect(`/admin/${kind}/${id}?saved=1`);}
/** revealResignation: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function revealResignation(id:string):Promise<{value?:string;version?:number;error?:string}>{await requireCapability('RESIGNATION_REASON_ACCESS');assertId(id);try{const data=await rpc('reveal_resignation_reason',{p_id:id});return {value:data.ciphertext?decryptHr(data.ciphertext,`${id}:resignation`):'',version:data.version};}catch{return {error:'퇴사 사유를 열람하지 못했습니다.'};}}
/** saveResignationReason: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveResignationReason(id:string,_state:FormState,form:FormData):Promise<FormState>{await requireCapability('RESIGNATION_REASON_ACCESS');assertId(id);try{const reason=field(form,'reason',5000);await rpc('save_resignation_reason',{p_id:id,p_ciphertext:encryptHr(reason,`${id}:resignation`),p_version:versionFrom(form)});}catch(error){return failure(error);}revalidatePath('/admin/offboarding/'+id);redirect(`/admin/offboarding/${id}?saved=1`);}
/** uploadResignation: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function uploadResignation(id:string,_state:FormState,form:FormData):Promise<FormState>{await requireCapability('RESIGNATION_REASON_ACCESS');assertId(id);try{
 const file=form.get('document');if(!(file instanceof File)||!file.size||file.size>10485760||!['application/pdf','image/png','image/jpeg'].includes(file.type))throw new ValidationError({document:'PDF, PNG, JPEG 파일을 10MB 이하로 첨부해 주세요.'});
 const bytes=Buffer.from(await file.arrayBuffer());const valid=file.type==='application/pdf'?bytes.subarray(0,5).toString()==='%PDF-':file.type==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes[0]===255&&bytes[1]===216&&bytes[2]===255;if(!valid)throw new ValidationError({document:'파일 형식과 내용을 확인해 주세요.'});
 const docId=await rpc('reserve_resignation_document',{p_id:id,p_filename:file.name.slice(0,200),p_mime:file.type,p_size:file.size});const client=await employeeClient();const {error}=await client.storage.from('resignation-letters').upload(`${id}/${docId}`,bytes,{contentType:file.type,upsert:false});if(error)throw error;await rpc('finish_resignation_document',{p_id:docId});
 }catch(error){return failure(error);}revalidatePath('/admin/offboarding/'+id);redirect(`/admin/offboarding/${id}?saved=1`);}
/** saveAnnouncement: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveAnnouncement(id:string|null,_state:FormState,form:FormData):Promise<FormState>{await requireCapability('ANNOUNCEMENT_MANAGE');if(id)assertId(id);const recordId=id||randomUUID();try{await rpc('save_announcement',{p_id:recordId,p_title:field(form,'title',200),p_body:field(form,'body',20000),p_publish:form.get('publish')==='on',p_version:versionFrom(form)});}catch(error){return failure(error);}revalidatePath('/announcements');redirect(`/announcements/${recordId}?saved=1`);}
/** saveFamily: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveFamily(id:string|null,_state:FormState,form:FormData):Promise<FormState>{await requireCapability('EMPLOYEE_ACCESS');if(id)assertId(id);const recordId=id||randomUUID();try{await rpc('save_family_registration',{p_id:recordId,...familyInput(form),p_version:versionFrom(form)});}catch(error){return failure(error);}
 // Issue #15: registration is independent of deferred automatic mail.
 revalidatePath('/family-events');redirect(`/family-events/${recordId}/edit?saved=1`);
}
/** publishFamily: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function publishFamily(id:string,_state:FormState,form:FormData):Promise<FormState>{await requireCapability('EMPLOYEE_ACCESS');assertId(id);const publish=form.get('publish')==='yes';try{await rpc('publish_family_post',{p_id:id,p_title:field(form,'board_title',200,publish),p_body:field(form,'board_body',5000,publish),p_publish:publish,p_version:versionFrom(form)});}catch(error){return failure(error);}revalidatePath('/family-events');redirect(`/family-events/${id}/edit?saved=1`);}
/** saveBirthdayTemplate: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveBirthdayTemplate(_state:FormState,form:FormData):Promise<FormState>{await requireCapability('SETTINGS_MANAGE');let year:number;try{const input=templateInput(form);year=input.p_year;await rpc('save_birthday_template',{...input,p_version:versionFrom(form)});}catch(error){return failure(error);}revalidatePath('/admin/settings/birthday-email');redirect(`/admin/settings/birthday-email?year=${year}&saved=1`);}
