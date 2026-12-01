/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 공식 투입 근거에 따른 이월 대상 검토.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 capture_carryover_evidence, review_carryover_candidate.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: saveCarryover의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 공식 투입 근거에 따른 이월 대상 검토: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {isUuid} from '../employees/validation';
import {revalidatePath} from 'next/cache';
/** saveCarryover: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function saveCarryover(form:FormData):Promise<{error?:string}>{
 await requireCapability('LEAVE_MANAGE');const db=await employeeClient();const action=String(form.get('action')||''),version=Number(form.get('version'));
 if(!Number.isSafeInteger(version)||version<0)return {error:'최신 상태를 확인해 주세요.'};
 let result;
 if(action==='capture'){
  const employee=String(form.get('employee')||''),year=Number(form.get('year'));if(!isUuid(employee)||!Number.isInteger(year)||year<1900||year>9998)return {error:'직원과 기준 연도를 확인해 주세요.'};
  result=await db.rpc('capture_carryover_evidence',{p_employee:employee,p_year:year,p_mode:String(form.get('mode')||''),p_source:String(form.get('source')||''),p_end:String(form.get('end')||'')||null,p_version:version,p_verified:form.get('verified')==='on'});
 }else if(action==='review'){
  const id=String(form.get('id')||'');if(!isUuid(id))return {error:'검토 항목을 확인해 주세요.'};
  result=await db.rpc('review_carryover_candidate',{p_id:id,p_version:version,p_state:String(form.get('state')||''),p_note:String(form.get('note')||'')});
 }else return {error:'지원하지 않는 작업입니다.'};
 if(result.error)return {error:'저장할 수 없습니다. 11월 30일 기준일, 실제 근거 및 최신 버전을 확인해 주세요. 당일 이후에는 날짜가 확인된 원본 대조가 필요합니다.'};
 revalidatePath('/admin/leave/carryover');revalidatePath('/leave/carryover');return {};
}
