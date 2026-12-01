/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:crypto, next/cache, @/lib/auth/access, @/lib/leave/data, @/lib/employees/validation, @/lib/employees/types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: saveHoliday의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {randomUUID} from 'node:crypto';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '@/lib/auth/access';
import {leaveRpc} from '@/lib/leave/data';
import {isUuid,validDate} from '@/lib/employees/validation';
import type {FormState} from '@/lib/employees/types';
/** saveHoliday: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function saveHoliday(_state:FormState,form:FormData):Promise<FormState>{
 await requireCapability('HOLIDAY_MANAGE');
 const id=String(form.get('id')||randomUUID()),day=String(form.get('day')||''),name=String(form.get('name')||'').trim(),version=Number(form.get('version')),active=form.get('active')!=='false';
 if(!isUuid(id)||!validDate(day)||!name||name.length>100||!Number.isInteger(version)||version<0)return {error:'날짜와 휴일명을 확인해 주세요.'};
 try{await leaveRpc('save_company_holiday',{p_id:id,p_day:day,p_name:name,p_version:version,p_active:active});}
 catch(error){const code=error&&typeof error==='object'&&'code'in error?error.code:'';return {error:code==='40001'?'달력이 변경되었습니다. 새로고침 후 다시 시도해 주세요.':'저장할 수 없습니다. 확인된 연도와 권한, 중복 날짜를 확인해 주세요.'};}
 for(const path of ['/admin/holidays','/leave/request','/leave/team-calendar','/leave/approvals'])revalidatePath(path);
 return {success:'저장했습니다.'};
}
