/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ../employees/validation, ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: workingDays, leaveInput, decisionItems의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {validDate,ValidationError,isUuid} from '../employees/validation';
import {UNITS,type Unit} from './types';
/** workingDays: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function workingDays(start:string,end:string,unit:string,holidays:readonly string[]=[]):number{
 if(!validDate(start)||!validDate(end)||end<start||start.slice(0,4)!==end.slice(0,4)||!Object.hasOwn(UNITS,unit)||(unit!=='FULL_DAY'&&start!==end))return 0;
 let n=0;for(let d=Date.parse(start);d<=Date.parse(end);d+=86400000){const day=new Date(d).getUTCDay();if(day!==0&&day!==6&&!holidays.includes(new Date(d).toISOString().slice(0,10)))n++;}
 return unit==='FULL_DAY'?n:n?0.5:0;
}
/** leaveInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function leaveInput(form:FormData,today:string){
 const start=String(form.get('start_date')||''),end=String(form.get('end_date')||''),unit=String(form.get('unit')||'');
 const reason=String(form.get('reason')||'').trim(),past=String(form.get('past_reason')||'').trim();
 const fields:Record<string,string>={};
 if(!workingDays(start,end,unit))fields.start_date='같은 연도의 평일을 선택해 주세요. 반차는 하루만 신청할 수 있습니다.';
 if(start<today&&!past)fields.past_reason='미리 신청하지 못한 사유를 입력해 주세요.';
 if(reason.length>2000||past.length>2000)fields.reason='사유는 2,000자 이내로 입력해 주세요.';
 if(Object.keys(fields).length)throw new ValidationError(fields);
 return {p_start:start,p_end:end,p_unit:unit as Unit,p_reason:reason,p_past_reason:past};
}
/** decisionItems: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function decisionItems(values:FormDataEntryValue[]){
 if(!values.length||values.length>100)throw new ValidationError({selection:'처리할 신청을 1~100건 선택해 주세요.'});
 const items=values.map(value=>{const [id,version]=String(value).split(':');if(!isUuid(id)||!/^\d{1,9}$/.test(version)||Number(version)<1)throw new ValidationError({selection:'선택 항목을 확인하고 새로고침해 주세요.'});return {id,version:Number(version)};});
 if(new Set(items.map(i=>i.id)).size!==items.length)throw new ValidationError({selection:'중복 선택을 확인해 주세요.'});
 return items;
}
