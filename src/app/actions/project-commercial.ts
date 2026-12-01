/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 save_project_commercial, archive_project, reserve_project_document, set_project_catalog_visibility.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: saveCommercial, archiveProject, uploadProjectDocument, setCatalogVisibility의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {randomUUID} from 'node:crypto';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient} from '@/lib/employees/data';
import {isUuid} from '@/lib/employees/validation';
import {validateCommercial} from '@/lib/projects/commercial';
import {validateDocument} from '@/lib/hr-documents/validation';
import {uploadProjectObject,finishVerifiedProjectDocument} from '@/lib/projects/commercial-storage';
/** failed: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function failed(error:unknown){if(error&&typeof error==='object'&&'code'in error&&error.code==='40001')return {error:'다른 변경이 있습니다. 입력 내용을 보관한 후 새로고침해 주세요.'};return {error:error instanceof Error?error.message:'저장할 수 없습니다. 권한과 입력값을 확인해 주세요.'};}
/** saveCommercial: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function saveCommercial(projectId:string,contracts:unknown,months:unknown):Promise<{error?:string;ok?:boolean}>{
 await requireCapability('PROJECT_MANAGE');if(!isUuid(projectId))return {error:'프로젝트를 확인해 주세요.'};
 try{const rows=validateCommercial(contracts,months);const {error}=await (await employeeClient()).rpc('save_project_commercial',{p_project:projectId,p_contracts:rows.contracts,p_months:rows.months});if(error)return failed(error);revalidatePath(`/admin/projects/${projectId}`);revalidatePath('/admin/projects');return {ok:true};}catch(e){return failed(e);}
}
/** archiveProject: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function archiveProject(projectId:string,version:number,archived:boolean):Promise<{error?:string;ok?:boolean}>{
 await requireCapability('PROJECT_MANAGE');if(!isUuid(projectId)||!Number.isInteger(version)||version<1||typeof archived!=='boolean')return {error:'프로젝트를 확인해 주세요.'};
 const {error}=await (await employeeClient()).rpc('archive_project',{p_id:projectId,p_version:version,p_archived:archived});if(error)return failed(error);revalidatePath('/admin/projects','layout');return {ok:true};
}
/** uploadProjectDocument: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function uploadProjectDocument(contractId:string,form:FormData):Promise<{error?:string;ok?:boolean}>{
 await requireCapability('PROJECT_MANAGE');if(!isUuid(contractId))return {error:'계약을 확인해 주세요.'};
 try{const file=form.get('file');if(!(file instanceof File))throw new Error('문서를 선택해 주세요.');const {bytes,hash}=await validateDocument(file);const client=await employeeClient(),id=randomUUID();const {data:path,error}=await client.rpc('reserve_project_document',{p_id:id,p_contract:contractId,p_filename:file.name,p_mime:file.type,p_size:file.size,p_sha256:hash});if(error||typeof path!=='string')return failed(error);await uploadProjectObject(path,bytes,file.type);await finishVerifiedProjectDocument({id,filename:file.name,mime_type:file.type,storage_path:path,sha256:hash,byte_size:bytes.length});revalidatePath('/admin/projects','layout');return {ok:true};}catch(e){return failed(e);}
}
/** setCatalogVisibility: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function setCatalogVisibility(projectId:string,version:number,visible:boolean):Promise<{error?:string;ok?:boolean}>{
 await requireCapability('PROJECT_MANAGE');
 if(!isUuid(projectId)||!Number.isInteger(version)||version<1||typeof visible!=='boolean')return {error:'프로젝트를 확인해 주세요.'};
 const {error}=await(await employeeClient()).rpc('set_project_catalog_visibility',{p_id:projectId,p_version:version,p_visible:visible});
 if(error)return {error:'저장하지 못했습니다. 권한과 최신 버전을 확인해 주세요.'};
 revalidatePath('/admin/projects','layout');revalidatePath('/career');return {ok:true};
}
