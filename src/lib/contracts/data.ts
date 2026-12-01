/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {readContractReason} from './reason';
import {createHash} from 'node:crypto';
import { notFound } from 'next/navigation';
import { requireCapability } from '../auth/access';
import { employeeClient } from '../employees/data';
import { decryptHr } from '../employees/crypto-server';
import { isUuid } from '../employees/validation';
import { readRows } from '../operations/data';
import { can } from '../permissions';
import { CONTRACT_COLUMNS,VERSION_COLUMNS,SIGNATURE_COLUMNS,EVENT_COLUMNS,TEMPLATE_COLUMNS,type Contract,type ContractVersion,type Signature,type ContractEvent,type ContractReason,type Template } from './types';
/** contractList: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function contractList(admin=false,employeeId?:string){
 await requireCapability(admin?'EMPLOYMENT_CONTRACT_MANAGE':'EMPLOYEE_ACCESS');
 const db=await employeeClient();
 const own=admin?null:(await db.rpc('current_employee_id')).data;
 if(!admin&&!own)return [];
 if(!admin&&employeeId&&employeeId!==own)notFound();
 return readRows<Contract>('employment_contract',CONTRACT_COLUMNS,employeeId?{employee_id:employeeId}:admin?{}:{employee_id:own},'created_at');
}
/** contractDetail: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function contractDetail(id:string,privateRequired=false){
 const principal=await requireCapability('EMPLOYEE_ACCESS');if(!isUuid(id))notFound();
 const db=await employeeClient();
 const c=(await readRows<Contract>('employment_contract',CONTRACT_COLUMNS,{id}))[0];
 if(!c)notFound();
 const own=(await db.rpc('current_employee_id')).data===c.employee_id;
 if(!own&&!can(principal,'EMPLOYMENT_CONTRACT_MANAGE'))notFound();
 const privateAccess=can(principal,'EMPLOYMENT_CONTRACT_PRIVATE_ACCESS')||(own&&c.sent_at!==null);
 if(privateRequired&&!privateAccess)notFound();
 const version=privateAccess?(await readRows<ContractVersion>('employment_contract_version',VERSION_COLUMNS,{contract_id:id,version:c.current_version},'version'))[0]:undefined;
 if(privateAccess&&!version)notFound();
 const body=version?decryptHr(version.encrypted_body,`contract:${id}:${version.version}`):undefined;
 if(version&&body!==undefined&&createHash('sha256').update(body).digest('hex')!==version.body_sha256)throw new Error('Contract integrity check failed');
 const signatures=privateAccess?await readRows<Signature>('employment_contract_signature',SIGNATURE_COLUMNS,{contract_id:id},'signed_at'):[];
 const events=await readRows<ContractEvent>('employment_contract_event',EVENT_COLUMNS,{contract_id:id},'occurred_at');
 const reasonRow=privateAccess?(await readRows<ContractReason>('employment_contract_reason','contract_id,action,encrypted_reason,created_at',{contract_id:id},'contract_id'))[0]:undefined;
 const reason=reasonRow?readContractReason(reasonRow.encrypted_reason,`contract:${id}:reason:${reasonRow.action}`,decryptHr):undefined;
 return {c,version,body,signatures,events,own,privateAccess,principal,reason};
}
/** contractTemplates: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function contractTemplates(){await requireCapability('EMPLOYMENT_CONTRACT_PRIVATE_ACCESS');return (await readRows<Template>('employment_contract_template',TEMPLATE_COLUMNS)).map(t=>({...t,body:decryptHr(t.encrypted_body,`contract-template:${t.id}`)}));}
