/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./engine.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: parseCriteria, safeEvidence의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {validDay,type Criteria,type Evidence} from './engine';
/** text: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
const text=(v:unknown,max=300)=>typeof v==='string'&&v.length<=max;
/** amount: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
const amount=(v:unknown)=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100000;
/** parseCriteria: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function parseCriteria(raw:unknown):Criteria{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('INVALID_INPUT');
 const c=raw as Criteria;
 if(Object.keys(c).some(k=>!['asOf','year','policyReference','rounding','evidence'].includes(k))||!text(c.asOf)||!validDay(c.asOf)||!Number.isInteger(c.year)||!text(c.policyReference)||!['UNKNOWN','EXACT','CEIL_HALF','CEIL_DAY'].includes(c.rounding)||!Array.isArray(c.evidence)||c.evidence.length>500)throw new Error('INVALID_CRITERIA');
 for(const e of c.evidence){if(!e||typeof e!=='object'||Object.keys(e).some(k=>!['employeeId','employeeVersion','lastEmploymentDate','employmentSource','applicability','applicabilitySource','periods','prorationNumerator','prorationDenominator','prorationSource','reconciliationSource','priorFiscalGranted','alreadyGranted'].includes(k))||!text(e.employeeId,36)||!Number.isSafeInteger(e.employeeVersion)||!text(e.lastEmploymentDate,10)||!text(e.employmentSource)||!['UNKNOWN','APPLIES','NOT_APPLIES'].includes(e.applicability)||!text(e.applicabilitySource)||!text(e.prorationSource)||!text(e.reconciliationSource)||![e.prorationNumerator,e.prorationDenominator,e.priorFiscalGranted,e.alreadyGranted].every(amount)||!Array.isArray(e.periods)||e.periods.length>1500||e.periods.some(p=>!p||!text(p.key,100)||!text(p.source)||!['UNKNOWN','QUALIFIED','NOT_QUALIFIED'].includes(p.result)||Object.keys(p).some(k=>!['key','result','source'].includes(k))))throw new Error('INVALID_EVIDENCE');}
 return c;
}
/** safeEvidence: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function safeEvidence(e:Evidence){return structuredClone(e);}
