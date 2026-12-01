/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const WEEKEND_COLUMNS='id,employee_id,work_date,start_minute,end_minute,break_minutes,net_minutes,indicative_days,project_id,reason,status,version,created_at,decided_at,decided_by';
export type WeekendWork={id:string;employee_id:string;work_date:string;start_minute:number;end_minute:number;break_minutes:number;net_minutes:number;indicative_days:number;project_id:string|null;reason:string;status:'PENDING'|'APPROVED'|'REJECTED'|'CANCELLED';version:number;created_at:string;decided_at:string|null;decided_by:string|null};
/** weekendTime: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export const weekendTime=(minute:number)=>`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
/** indicativeDays: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export const indicativeDays=(minutes:number)=>minutes>=480?1:minutes>=240?0.5:0;
/** minuteValue: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function minuteValue(value:FormDataEntryValue|null){if(typeof value!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))throw Error('INVALID_TIME');const [h,m]=value.split(':').map(Number);return h*60+m;}
