/** 별도 급여 조회 권한의 경영지원/대표자만 진입한다. 기존 직원 Master를 재사용한다. */
import {payrollData} from '@/lib/payroll/data';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient,type SearchParams} from '@/lib/employees/data';
import {can} from '@/lib/permissions';
import {PayrollWorkspace} from './workspace';
export async function PayrollScreen({query}:{query:SearchParams}){
 const principal=await requireCapability('PAYROLL_READ');const period=typeof query.period==='string'?query.period:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
 const rows=await payrollData(period);const db=await employeeClient();const {data,error}=await db.from('employee').select('id,name').order('name');if(error)throw Error('직원 목록 조회 실패');
 return <PayrollWorkspace rows={rows} people={data||[]} period={period} manage={can(principal,'PAYROLL_MANAGE')}/>;
}
