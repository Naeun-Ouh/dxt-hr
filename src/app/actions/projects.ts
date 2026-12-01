/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 current_employee_id, project_assignment, career, delete_project_record.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: saveProjectRecord, deleteProjectRecord의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireCapability } from '@/lib/auth/access';
import { employeeClient } from '@/lib/employees/data';
import type { FormState } from '@/lib/employees/types';
import { isUuid, ValidationError, versionFrom } from '@/lib/employees/validation';
import { projectInput, type Kind } from '@/lib/projects/validation';
/** failure: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function failure(error: unknown): FormState {
 if (error instanceof ValidationError) return {error:error.message, fields:error.fields};
 const code = error && typeof error==='object' && 'code' in error ? error.code : '';
 if (code==='40001') return {error:'다른 사용자가 변경했습니다. 새로고침 후 다시 시도해 주세요.'};
 if (code==='23503') return {error:'연결된 투입·변경 이력·커리어가 있어 삭제할 수 없거나, 선택한 정보가 존재하지 않습니다.'};
 if (code==='23514') return {error:'날짜와 입력값을 확인해 주세요. 투입 기간은 프로젝트 기간 안에 있어야 합니다.'};
 return {error:'저장할 수 없습니다. 권한과 입력값을 확인해 주세요.'};
}
/** saveProjectRecord: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function saveProjectRecord(kind: Kind, id: string | null, _previous: FormState, form: FormData): Promise<FormState> {
 await requireCapability(kind === 'career' ? 'EMPLOYEE_ACCESS' : 'PROJECT_MANAGE');
 if (!['project','assignment','career'].includes(kind) || (id && !isUuid(id))) return failure(null);
 const target = id || randomUUID(); let destination = '/admin/projects';
 try {
  const values = projectInput(kind,form), version = versionFrom(form), client = await employeeClient();
  if ((id && version<1) || (!id && version!==0)) return failure(null);
  if (kind==='career') {
   // Explicit action ownership check, in addition to the independent RPC/RLS boundary.
   const {data: owner, error} = await client.rpc('current_employee_id');
   if (error || !owner) return failure(null);
   const {data: assignment} = await client.from('project_assignment').select('id').eq('id',values.assignment_id).eq('employee_id',owner).maybeSingle();
   if (!assignment) return failure(null);
   if (id) {
    const {data: record} = await client.from('career').select('id').eq('id',id).eq('employee_id',owner).maybeSingle();
    if (!record) return failure(null);
   }
  }
  const {error} = await client.rpc(`save_${kind}`,{p_id:target,p_values:values,p_expected_version:version});
  if (error) return failure(error);
  destination = kind==='career' ? `/career/${target}/edit` : `/admin/projects/${kind==='project' ? target : values.project_id}`;
 } catch(error) { return failure(error); }
 revalidatePath('/','layout');
 redirect(`${destination}?saved=1`);
}
/** deleteProjectRecord: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function deleteProjectRecord(kind: 'project' | 'assignment', id: string, projectId: string, _previous: FormState, form: FormData): Promise<FormState> {
 await requireCapability('PROJECT_MANAGE');
 if (!['project','assignment'].includes(kind) || !isUuid(id) || !isUuid(projectId)) return failure(null);
 try {
  const {error} = await (await employeeClient()).rpc('delete_project_record',{p_kind:kind,p_id:id,p_expected_version:versionFrom(form)});
  if (error) return failure(error);
 } catch(error) {return failure(error);}
 revalidatePath('/','layout');
 redirect(kind==='project' ? '/admin/projects?deleted=1' : `/admin/projects/${projectId}?deleted=1`);
}
