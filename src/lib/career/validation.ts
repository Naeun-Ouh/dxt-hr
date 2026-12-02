/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 직원 직접 입력 Career 검증. 입력: 본인 폼, 출력: 검증 오류 또는 정상 판정.
 * 정책: 공식 Assignment와 독립. 월 단위 날짜는 정밀도를 별도 보존하고 원본 없는 값을 추정하지 않는다.
 * 권한: 서버 인증과 DB 소유권 검사를 별도로 수행. 변경 시 입력·Excel·RPC 테스트를 함께 확인한다. */
import {validDate,isUuid} from '../employees/validation';
export type ProfileEntry={name:string;detail?:string;start?:string;end?:string;level?:string};
/** entries: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function entries(values:(string|ProfileEntry)[]):ProfileEntry[]{return values.map(v=>typeof v==='string'?{name:v}:v);}
/** entryText: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function entryText(v:string|ProfileEntry):string{return typeof v==='string'?v:[v.name,v.detail,[v.start,v.end].filter(Boolean).join(' ~ '),v.level].filter(Boolean).join(' · ');}
/** checkEntries: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function checkEntries(value:unknown){
 if(!Array.isArray(value)||value.length>50)throw Error('항목은 종류별 50개 이하로 입력하세요.');
 for(const raw of value){const v=typeof raw==='string'?{name:raw}:raw;
  if(!v||typeof v!=='object'||Array.isArray(v)||typeof v.name!=='string'||!v.name.trim()||v.name.length>500)throw Error('항목 이름은 1~500자로 입력하세요.');
  for(const [k,s] of Object.entries(v))if(!['name','detail','start','end','level'].includes(k)||typeof s!=='string'||s.length>500)throw Error('항목 형식과 길이를 확인하세요.');
  for(const k of ['start','end'])if(v[k]&&(!/^(19|[2-9]\d)\d{2}-(0[1-9]|1[0-2])$/.test(v[k])))throw Error('기간은 YYYY-MM 형식으로 입력하세요.');
  if(v.start&&v.end&&v.start>v.end)throw Error('종료월은 시작월 이후여야 합니다.');
 }
}
/** validateCareerPayload: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function validateCareerPayload(kind:'rows'|'profile'|'all',payload:unknown){
 if(!payload||typeof payload!=='object')throw Error('입력을 확인하세요.');
 const all=payload as {profile?:Record<string,unknown>;rows?:unknown[]};
 const profile=kind==='profile'?payload as Record<string,unknown>:kind==='all'?all.profile:null;
 const rows=kind==='rows'?payload:kind==='all'?all.rows:null;
 if(profile){
  if(Object.keys(profile).some(k=>!['first_it_start','first_it_precision','education','prior_employment','certificates','role_tags','skill_tags'].includes(k)))throw Error('프로필 항목을 확인하세요.');
  for(const k of ['education','prior_employment','certificates'])checkEntries(profile[k]);
  for(const k of ['role_tags','skill_tags']){const a=profile[k];if(!Array.isArray(a)||a.length>50||a.some(v=>typeof v!=='string'||!v.trim()||v.length>100))throw Error('태그는 각 100자, 50개 이하입니다.');}
  const d=profile.first_it_start;if(d&&(typeof d!=='string'||!validDate(d)))throw Error('IT 경력 시작일을 확인하세요.');
  if(profile.first_it_precision&&!['DAY','MONTH'].includes(String(profile.first_it_precision)))throw Error('날짜 단위를 확인하세요.');
  if(d&&profile.first_it_precision==='MONTH'&&!String(d).endsWith('-01'))throw Error('월 입력 형식을 확인하세요.');
 }
 if(rows){if(!Array.isArray(rows)||rows.length>100)throw Error('경력은 100개 이하로 입력하세요.');for(const row of rows){
  if(!row||!isUuid(row.id)||!Number.isInteger(row.version)||row.version<0||!row.values)throw Error('경력 식별정보를 확인하세요.');const v=row.values;
  if(Object.keys(v).some(k=>!['project_id','prior_project_name','source_kind','start_date','end_date','date_precision','customer_name','job_function','role','responsibilities','skills'].includes(k)))throw Error('경력 항목을 확인하세요.');
  if(!['DXT','PRIOR'].includes(v.source_kind)||v.source_kind==='DXT'&&!isUuid(v.project_id||'')||v.source_kind==='PRIOR'&&(!v.prior_project_name?.trim()||v.project_id))throw Error('DXT 프로젝트는 공식 목록에서, 이전 프로젝트는 직접 입력하세요.');
  if(!validDate(v.start_date||'')||v.end_date&&(!validDate(v.end_date)||v.end_date<v.start_date))throw Error('경력 기간을 확인하세요.');
  if(v.date_precision&&!['DAY','MONTH'].includes(v.date_precision))throw Error('날짜 단위를 확인하세요.');
  if(v.date_precision==='MONTH'&&(!v.start_date.endsWith('-01')||v.end_date&&!v.end_date.endsWith('-01')))throw Error('월 입력 형식을 확인하세요.');
  for(const [k,max] of [['prior_project_name',200],['customer_name',200],['job_function',100],['role',100],['responsibilities',10000]] as const)if(v[k]!=null&&(typeof v[k]!=='string'||v[k].length>max))throw Error(`${k} 입력 길이를 확인하세요.`);
  if(!Array.isArray(v.skills)||v.skills.length>30||v.skills.some((s:unknown)=>typeof s!=='string'||!s.trim()||s.length>100))throw Error('기술은 각 100자, 30개 이하입니다.');
 }}
}
