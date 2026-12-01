/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 별도 급여 조회 권한의 경영지원/대표자만 진입한다. 기존 직원 Master를 재사용한다. */
import {payrollData} from '@/lib/payroll/data';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient,type SearchParams} from '@/lib/employees/data';
import {can} from '@/lib/permissions';
import {PayrollWorkspace} from './workspace';
/** PayrollScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function PayrollScreen({query}:{query:SearchParams}){
 const principal=await requireCapability('PAYROLL_READ');const period=typeof query.period==='string'?query.period:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
 const rows=await payrollData(period);const db=await employeeClient();const {data,error}=await db.from('employee').select('id,name').order('name');if(error)throw Error('직원 목록 조회 실패');
 return <PayrollWorkspace rows={rows} people={data||[]} period={period} manage={can(principal,'PAYROLL_MANAGE')}/>;
}
