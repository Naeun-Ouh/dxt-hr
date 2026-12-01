/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./types, ./validation.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: balanceExperience, requestExperience, annualGrantEvidence의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type {Source,LeaveRequest,Bucket} from './types';
import {workingDays} from './validation';
/** Read-only display model. Never substitutes for the locked database allocation. */
/** balanceExperience: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function balanceExperience(sources:Source[],requests:LeaveRequest[],asOf:string){
 const known=sources.filter(s=>s.validity_confirmed&&s.valid_from&&s.valid_until);
 const usable=known.filter(s=>s.valid_from!<=asOf&&s.valid_until!>=asOf);
 const pending=requests.filter(r=>r.status==='PENDING');
 const annualPending=pending.filter(r=>r.kind!=='BIRTHDAY').reduce((n,r)=>n+Number(r.days),0);
 const available=usable.filter(s=>s.bucket!=='BIRTHDAY').reduce((n,s)=>n+Number(s.balance),0);
 const horizon=new Date(asOf+'T00:00:00Z');horizon.setUTCDate(horizon.getUTCDate()+60);
 return {available,pending:annualPending,birthdayPending:pending.filter(r=>r.kind==='BIRTHDAY').reduce((n,r)=>n+Number(r.days),0),
  estimated:Math.max(0,available-annualPending),shortfall:Math.max(0,annualPending-available),
  unknown:sources.filter(s=>!s.validity_confirmed).reduce((n,s)=>n+Number(s.balance),0),
  expiring:usable.filter(s=>s.valid_until!<=horizon.toISOString().slice(0,10)).reduce((n,s)=>n+Number(s.balance),0),
  buckets:Object.fromEntries((['ANNUAL','CARRYOVER','SUBSTITUTE','BIRTHDAY'] as Bucket[]).map(b=>[b,{known:sources.some(s=>s.bucket===b&&s.validity_confirmed),available:usable.filter(s=>s.bucket===b).reduce((n,s)=>n+Number(s.balance),0)}])) as Record<Bucket,{known:boolean;available:number}>};
}
/** requestExperience: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function requestExperience(start:string,end:string,unit:string,sources:Source[],holidays:string[]){
 const workDates:string[]=[],weekends:string[]=[],excluded:string[]=[];
 const a=Date.parse(start),b=Date.parse(end);
 if(Number.isFinite(a)&&Number.isFinite(b)&&b>=a&&b-a<=366*86400000){
  for(let d=a;d<=b;d+=86400000){const date=new Date(d),key=date.toISOString().slice(0,10);if([0,6].includes(date.getUTCDay()))weekends.push(key);else if(holidays.includes(key))excluded.push(key);else workDates.push(key);}
 }
 const days=workingDays(start,end,unit,holidays),first=workDates[0],last=workDates.at(-1);
 const eligible=sources.filter(s=>s.bucket!=='BIRTHDAY'&&s.validity_confirmed&&first&&last&&s.valid_from!<=first&&s.valid_until!>=last);
 const split=sources.some(s=>s.bucket!=='BIRTHDAY'&&s.validity_confirmed&&Number(s.balance)>0&&workDates.some(d=>s.valid_from!<=d&&s.valid_until!>=d)&&workDates.some(d=>d<s.valid_from!||d>s.valid_until!));
 let remaining=days;
 const allocation=(['SUBSTITUTE','CARRYOVER','ANNUAL'] as const).map(bucket=>{const available=eligible.filter(s=>s.bucket===bucket).reduce((n,s)=>n+Number(s.balance),0),taken=Math.min(remaining,available);remaining-=taken;return {bucket,available,taken,after:available-taken};});
 return {workDates,weekends,excluded,days,allocation,split,available:allocation.reduce((n,a)=>n+a.available,0),shortfall:remaining,crossYear:start.slice(0,4)!==end.slice(0,4)};
}

/** Event totals, never reconstructed from a current balance or imported opening balance. */
/** annualGrantEvidence: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function annualGrantEvidence(rows:import('./types').Ledger[],sources:{id:string;legacy:boolean}[],year:number){
 const ids=new Set(sources.filter(s=>!s.legacy).map(s=>s.id));
 const annual=rows.filter(r=>r.year===year&&r.bucket==='ANNUAL');
 const confirmed=annual.filter(r=>ids.has(r.source_id));
 return {positive:confirmed.filter(r=>r.event_type==='ADJUSTMENT'&&Number(r.amount_delta)>0).reduce((n,r)=>n+Number(r.amount_delta),0),
  negative:-confirmed.filter(r=>r.event_type==='ADJUSTMENT'&&Number(r.amount_delta)<0).reduce((n,r)=>n+Number(r.amount_delta),0),
  used:-annual.filter(r=>r.event_type==='DEDUCTION'||r.event_type==='REVERSAL').reduce((n,r)=>n+Number(r.amount_delta),0),
  hasEvidence:confirmed.some(r=>r.event_type==='ADJUSTMENT'&&Number(r.amount_delta)>0),legacyUnverified:sources.some(s=>s.legacy)||annual.some(r=>!ids.has(r.source_id))};
}
