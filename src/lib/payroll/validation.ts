/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./types, ../employees/validation.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: validatePayroll, currentPayroll, payrollSummary의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 입력 누락을 0원으로 바꾸지 않고 원 단위 확인값만 받는다. 세금·연봉 인상률은 계산하지 않는다. */
import {payrollKinds,type PayrollRecord,type PayrollValues,type PayrollView} from './types';
import {isUuid} from '../employees/validation';
/** date: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
const date=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
/** validatePayroll: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function validatePayroll(form:Record<string,string>){
 const amount=(v:string)=>{if(!v.trim())return null;if(!/^\d{1,12}$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error('금액은 0 이상의 원 단위 정수로 입력하세요.');return Number(v);};
 if(!isUuid(form.id)||!isUuid(form.employee)||!/^\d{4}-\d{2}$/.test(form.period)||!date(form.period+'-01'))throw Error('직원과 귀속월을 확인하세요.');
 if(!Object.hasOwn(payrollKinds,form.kind)||!['REVIEW','VERIFIED','VOID'].includes(form.status))throw Error('종류와 검토 상태를 확인하세요.');
 if(!form.source.trim()||form.source.trim().length>100)throw Error('개인정보 없는 원본 식별번호를 입력하세요.');
 for(const k of ['included','previous'])if(form[k]&&!isUuid(form[k]))throw Error('연결 기록을 확인하세요.');
 const values:PayrollValues={base:amount(form.base||''),hardship:amount(form.hardship||''),bonus:amount(form.bonus||''),gross:amount(form.gross),paid:amount(form.paid),paidDate:form.paidDate||null,effectiveDate:form.effectiveDate||null,reason:form.reason.trim(),reference:form.reference.trim()};
 if(values.gross!==null&&[values.base,values.hardship,values.bonus].reduce<number>((total,v)=>total+(v??0),0)>values.gross)throw Error('확인된 급여 구성액 합계가 총액을 초과합니다. 원본을 확인하세요.');
 if(!values.reason||values.reason.length>1000||values.reference.length>500)throw Error('근거 사유를 1~1000자로 입력하세요.');
 for(const v of [values.paidDate,values.effectiveDate])if(v&&!date(v))throw Error('날짜를 확인하세요.');
 if((values.paid!==null)!==!!values.paidDate)throw Error('실지급액과 지급일은 함께 확인해야 합니다.');
 if(form.kind==='SALARY_CHANGE'&&(values.paid!==null||!values.effectiveDate||form.included))throw Error('연봉 변경은 적용일을 기록하며 지급액에 합산하지 않습니다.');
 if(form.status==='VERIFIED'&&(values.gross===null||!values.reference))throw Error('확정에는 총액과 원본 근거가 필요합니다.');
 if(form.included&&values.paid!==null)throw Error('포함 상여의 실지급액은 연결된 월 급여 원본에만 기록하세요.');
 if(form.included&&!['BONUS','INCENTIVE'].includes(form.kind))throw Error('상여·성과급만 월 급여에 포함할 수 있습니다.');
 if(form.status==='VOID'&&!form.previous)throw Error('무효 처리는 기존 기록의 정정으로 등록하세요.');
 return {id:form.id,employee:form.employee,period:form.period+'-01',kind:form.kind as PayrollRecord['kind'],status:form.status as PayrollRecord['status'],source:form.source.trim(),included:form.included||null,previous:form.previous||null,values};
}
/** 이전 버전을 남긴 채 최신 기록만 집계한다. 급여에 포함된 상여와 연봉 변경은 총액에 더하지 않는다. */
/** currentPayroll: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function currentPayroll<T extends Pick<PayrollRecord,'id'|'supersedes'>>(rows:T[]){const old=new Set(rows.map(r=>r.supersedes));return rows.filter(r=>!old.has(r.id));}
/** payrollSummary: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function payrollSummary(rows:PayrollView[]){const current=currentPayroll(rows).filter(r=>r.status!=='VOID');const verified=current.filter(r=>r.status==='VERIFIED'&&r.kind!=='SALARY_CHANGE'&&!r.included_in);return {gross:verified.reduce((s,r)=>s+(r.values.gross??0),0),paid:verified.reduce((s,r)=>s+(r.values.paid??0),0),unconfirmed:current.filter(r=>r.status==='REVIEW').length,missingPaid:verified.filter(r=>r.values.paid===null).length};}
