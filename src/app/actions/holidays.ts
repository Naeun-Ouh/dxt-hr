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
