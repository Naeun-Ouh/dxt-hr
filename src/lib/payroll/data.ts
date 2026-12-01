/** 서버에서 별도 급여 권한을 재확인한 다음 해당 월 암호문만 복호화한다. 개인별 정보는 로그에 남기지 않는다. */
import 'server-only';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {decryptHr} from '../employees/crypto-server';
import {PAYROLL_COLUMNS,type PayrollRecord,type PayrollValues,type PayrollView} from './types';
export async function payrollData(period:string):Promise<PayrollView[]>{
 await requireCapability('PAYROLL_READ','/admin/payroll');
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))throw Error('귀속월을 확인하세요.');
 const db=await employeeClient();const {data,error}=await db.from('payroll_record').select(PAYROLL_COLUMNS).eq('period',period+'-01').order('created_at').limit(1001);
 if(error||!data||data.length>1000)throw Error('급여 기록 조회 범위를 확인하세요.');
 return (data as PayrollRecord[]).map(({encrypted_payload,...row})=>({...row,values:JSON.parse(decryptHr(encrypted_payload,`${row.id}:payroll`)) as PayrollValues}));
}
