/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 server-only, next/navigation, ../employees/data, ../auth/access, ../operations/data, ../employees/validation.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: leaveRpc, ownEmployee, today, summary, requests, requestDetail, ledger, history의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {notFound} from 'next/navigation';
import {employeeClient} from '../employees/data';
import {currentEmployeeId,requireCapability} from '../auth/access';
import {readRows} from '../operations/data';
import {isUuid} from '../employees/validation';
import {REQUEST_COLUMNS,LEDGER_COLUMNS,HISTORY_COLUMNS,type LeaveRequest,type Summary,type Ledger,type History,type CalendarEntry} from './types';
/** leaveRpc: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function leaveRpc<T>(name:string,args:Record<string,unknown>={}):Promise<T>{const {data,error}=await(await employeeClient()).rpc(name,args);if(error)throw error;return data as T;}
/** ownEmployee: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function ownEmployee(){await requireCapability('EMPLOYEE_ACCESS');return currentEmployeeId();}
/** today: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function today(){return leaveRpc<string>('leave_today');}
/** summary: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function summary(id:string,year:number){await requireCapability('EMPLOYEE_ACCESS');return leaveRpc<Summary>('leave_summary',{p_employee:id,p_year:year});}
/** requests: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function requests(employee?:string){await requireCapability('EMPLOYEE_ACCESS');return readRows<LeaveRequest>('leave_request',REQUEST_COLUMNS,employee?{employee_id:employee}:{},'start_date');}
/** requestDetail: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function requestDetail(id:string){await requireCapability('EMPLOYEE_ACCESS');if(!isUuid(id))notFound();const r=(await readRows<LeaveRequest>('leave_request',REQUEST_COLUMNS,{id}))[0];if(!r)notFound();return r;}
/** ledger: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function ledger(id:string,year:number){await requireCapability('EMPLOYEE_ACCESS');const [rows,ownRequests]=await Promise.all([readRows<Ledger>('leave_ledger',LEDGER_COLUMNS,{employee_id:id},'occurred_at'),requests(id)]);const ids=new Set(ownRequests.filter(r=>r.start_date.startsWith(String(year))).map(r=>r.id));return rows.filter(r=>r.year===year||(r.request_id&&ids.has(r.request_id)));}
/** history: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function history(id:string){await requestDetail(id);return readRows<History>('leave_history',HISTORY_COLUMNS,{request_id:id},'occurred_at');}
/** calendar: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function calendar(month:string){await requireCapability('EMPLOYEE_ACCESS');return leaveRpc<CalendarEntry[]>('leave_calendar',{p_month:month});}
/** grantEvidence: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function grantEvidence(id:string,year:number){
 await requireCapability('EMPLOYEE_ACCESS');
 const [rows,sources]=await Promise.all([ledger(id,year),readRows<{id:string;legacy:boolean}>('leave_source','id,legacy',{employee_id:id,year,bucket:'ANNUAL'})]);
 return {rows,sources};
}
