/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {notFound} from 'next/navigation';
import {requireCapability} from '../auth/access';
import {isUuid} from '../employees/validation';
import {readRows} from '../operations/data';
import {leaveRpc,ownEmployee,today} from './data';
import {WEEKEND_COLUMNS,type WeekendWork} from './weekend';
/** weekendRecord: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function weekendRecord(id:string){await requireCapability('EMPLOYEE_ACCESS');if(!isUuid(id))notFound();const row=(await readRows<WeekendWork>('weekend_work',WEEKEND_COLUMNS,{id}))[0];if(!row)notFound();return row;}
/** weekendData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function weekendData(review:boolean){
 await requireCapability(review?'TEAM_LEAVE_APPROVE':'EMPLOYEE_ACCESS');const self=await ownEmployee();
 const rows=review?await readRows<WeekendWork>('weekend_work',WEEKEND_COLUMNS,{},'work_date'):self?await readRows<WeekendWork>('weekend_work',WEEKEND_COLUMNS,{employee_id:self},'work_date'):[];
 const allowed:Record<string,boolean>={};if(review)await Promise.all([...new Set(rows.map(r=>r.employee_id))].map(async id=>{allowed[id]=await leaveRpc<boolean>('weekend_work_reviewer',{p_employee:id});}));
 return {rows,self,allowed,today:await today()};
}
