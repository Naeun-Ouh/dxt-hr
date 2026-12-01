/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: UNITS, Unit, STATES, BUCKETS, Bucket, Source, LeaveRequest, Summary의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const UNITS={FULL_DAY:'연차',AM_HALF:'오전 반차',PM_HALF:'오후 반차'} as const;
export type Unit=keyof typeof UNITS;
export const STATES={PENDING:'대기',APPROVED:'승인',REJECTED:'거절',CANCELLED:'취소'} as const;
export const BUCKETS={SUBSTITUTE:"대체휴가",CARRYOVER:"이월연차",ANNUAL:"당해연차",BIRTHDAY:"생일 반차"} as const;
export type Bucket=keyof typeof BUCKETS;
export interface Source{id:string;year:number;bucket:Bucket;valid_from:string|null;valid_until:string|null;validity_confirmed:boolean;receiving_year:number|null;usable_balance:number;note:string;balance:number;version:number}
export interface LeaveRequest{birthday_project_id:string|null;birthday_exception:boolean;kind:"ANNUAL"|"BIRTHDAY";benefit_year:number|null;exception_reason:string;id:string;employee_id:string;start_date:string;end_date:string;unit:Unit;days:number;reason:string;past_reason:string;status:keyof typeof STATES;version:number;created_at:string;decided_by:string|null;decided_at:string|null}
export interface Summary{as_of:string;historical_balance:number;buckets:Record<Bucket,number>;employee_id:string;year:number;version:number;balance:number;adjusted:number;used:number}
export interface Ledger{source_id:string;reversal_of:string|null;id:string;employee_id:string;year:number;bucket:string;amount_delta:number;event_type:'ADJUSTMENT'|'DEDUCTION'|'REVERSAL';request_id:string|null;actor_id:string;note:string;occurred_at:string}
export interface History{id:string;request_id:string;action:string;actor_id:string;note:string;occurred_at:string}
export interface CalendarEntry{work_dates?:string[]|null;name:string;start_date:string;end_date:string;unit:Unit}
export const REQUEST_COLUMNS='birthday_project_id,birthday_exception,kind,benefit_year,exception_reason,id,employee_id,start_date,end_date,unit,days,reason,past_reason,status,version,created_at,decided_by,decided_at';
export const LEDGER_COLUMNS='source_id,reversal_of,id,employee_id,year,bucket,amount_delta,event_type,request_id,actor_id,note,occurred_at';
export const HISTORY_COLUMNS='id,request_id,action,actor_id,note,occurred_at';
export const EVENT_LABELS:Record<string,string>={ADJUSTMENT:'관리자 조정',DEDUCTION:'사용 차감',REVERSAL:'취소 반환',SUBMITTED:'신청',AUTO_APPROVED:'팀장 자동 승인',APPROVED:'승인',REJECTED:'거절',CANCELLED:'취소'};
