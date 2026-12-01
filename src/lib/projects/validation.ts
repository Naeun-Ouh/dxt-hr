/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ../employees/validation, ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: Kind, projectInput의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { isUuid, validDate, ValidationError } from '../employees/validation';
import { STATUSES } from './types';
export type Kind = 'project' | 'assignment' | 'career';
/** projectInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function projectInput(kind: Kind, form: FormData) {
 const fields: Record<string,string> = {}, values: Record<string, string | string[]> = {};
 const required = kind === 'project' ? ['customer_name','name','start_date','current_end_date','pm_employee_id','work_location','status'] : kind === 'assignment' ? ['project_id','employee_id','start_date','end_date','role','status'] : ['assignment_id','job_function','role','responsibilities'];
 for (const key of required) {
  const value = typeof form.get(key) === 'string' ? String(form.get(key)).trim() : '';
  values[key] = value;
  const max = key === 'responsibilities' ? 10000 : ['role','job_function'].includes(key) ? 100 : 200;
  if (!value || value.length > max) fields[key] = `필수 항목입니다. ${max}자 이내로 입력해 주세요.`;
  if (key.endsWith('_id') && !isUuid(value)) fields[key] = '목록에서 선택해 주세요.';
  if (key.endsWith('_date') && !validDate(value)) fields[key] = '올바른 날짜를 입력해 주세요.';
 }
 if ('status' in values && !Object.hasOwn(STATUSES,String(values.status))) fields.status = '상태를 선택해 주세요.';
 const end = kind === 'project' ? 'current_end_date' : 'end_date';
 if (values.start_date && values[end] < values.start_date) fields[end] = '종료일은 시작일 이후여야 합니다.';
 if (kind === 'project') { values.reason = String(form.get('reason') || '').trim(); if (values.reason.length > 1000) fields.reason='1000자 이내로 입력해 주세요.'; }
 if (kind === 'career') {
  values.skills = [...new Set(String(form.get('skills') || '').split(',').map(s=>s.trim()).filter(Boolean))];
  if (values.skills.length > 30 || values.skills.some(s=>s.length>100)) fields.skills='기술은 각 100자, 최대 30개까지 입력해 주세요.';
 }
 if (Object.keys(fields).length) throw new ValidationError(fields);
 return values;
}
