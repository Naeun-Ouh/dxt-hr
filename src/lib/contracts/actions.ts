/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 create_contract_template, create_employment_contracts.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ContractResult, saveTemplate, createContracts, contractAction의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import { createHash,randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requireCapability } from '../auth/access';
import { employeeClient } from '../employees/data';
import { encryptHr } from '../employees/crypto-server';
import { isUuid,validDate } from '../employees/validation';
import { can } from '../permissions';
import { contractDetail } from './data';
import { finalizeContract } from './storage';
export interface ContractResult {error?:string;success?:string;id?:string}
/** digest: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const digest=(body:string)=>createHash('sha256').update(body,'utf8').digest('hex');
/** bodyFrom: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const bodyFrom=(form:FormData)=>{const value=String(form.get('body')||'').trim();if(!value||value.length>30000||/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(value))throw new Error('Invalid body');return value;};
/** saveTemplate: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveTemplate(_state:ContractResult,form:FormData):Promise<ContractResult>{
 await requireCapability('EMPLOYMENT_CONTRACT_PRIVATE_ACCESS');
 try{const id=randomUUID(),body=bodyFrom(form),name=String(form.get('name')||'').trim();if(!name||name.length>120)throw new Error('Invalid name');const db=await employeeClient();const {error}=await db.rpc('create_contract_template',{p_id:id,p_name:name,p_body:encryptHr(body,`contract-template:${id}`)});if(error)throw error;revalidatePath('/admin/contracts');return {success:'새 양식 버전이 저장되었습니다.'};}catch{return {error:'양식을 저장하지 못했습니다. 입력과 권한을 확인해 주세요.'};}
}
/** createContracts: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function createContracts(_state:ContractResult,form:FormData):Promise<ContractResult>{
 await requireCapability('EMPLOYMENT_CONTRACT_PRIVATE_ACCESS');
 try{const body=bodyFrom(form),ids=[...new Set(form.getAll('employee_id').map(String))];if(!ids.length||ids.length>100||ids.some(id=>!isUuid(id)))throw new Error('Invalid employees');const items=ids.map(employee_id=>{const id=randomUUID();return {id,employee_id,body:encryptHr(body,`contract:${id}:1`),hash:digest(body)};});const template=String(form.get('template_id')||'');if(template&&!isUuid(template))throw new Error('Invalid template');const db=await employeeClient();const {error}=await db.rpc('create_employment_contracts',{p_items:items,p_template:template||null});if(error)throw error;revalidatePath('/admin/contracts');return {success:`${items.length}건을 작성했습니다. 각 계약을 미리보기한 후 발송해 주세요.`,id:items[0].id};}catch{return {error:'계약을 생성하지 못했습니다. 직원 선택과 본문을 확인해 주세요.'};}
}
/** contractAction: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function contractAction(_state:ContractResult,form:FormData):Promise<ContractResult>{
 const principal=await requireCapability('EMPLOYEE_ACCESS');const id=String(form.get('id')||''),version=Number(form.get('version')),action=String(form.get('action')||'');
 if(!isUuid(id)||!Number.isSafeInteger(version)||version<1)return {error:'유효하지 않은 계약입니다.'};
 const {c,own}=await contractDetail(id);
 try{
 const db=await employeeClient();let rpc:string,args:Record<string,unknown>={p_id:id,p_version:version};
 if(action==='DUE_DATE'){
  if(!can(principal,'EMPLOYMENT_CONTRACT_MANAGE'))throw new Error('Forbidden');const due=String(form.get('due_date')||''),dueVersion=Number(form.get('due_version'));if((due&&!validDate(due))||!Number.isSafeInteger(dueVersion)||dueVersion<0)throw new Error('Invalid due date');rpc='set_contract_due_date';args={...args,p_due_version:dueVersion,p_due:due||null};
 }else if(action==='EMPLOYEE_SIGN'||action==='COMPANY_SIGN'){
  if(action==='EMPLOYEE_SIGN'&&!own)throw new Error('Forbidden');if(action==='COMPANY_SIGN'&&!can(principal,'EMPLOYMENT_CONTRACT_COMPANY_SIGN'))throw new Error('Forbidden');
  if(form.get('consent')!=='on')throw new Error('Consent required');
  rpc=action==='EMPLOYEE_SIGN'?'sign_employee_contract':'sign_company_contract';args={...args,p_hash:String(form.get('hash')||''),p_consent:true};
 }else if(action==='REVISE'){
  if(!can(principal,'EMPLOYMENT_CONTRACT_PRIVATE_ACCESS'))throw new Error('Forbidden');const body=bodyFrom(form);rpc='revise_employment_contract';args={...args,p_body:encryptHr(body,`contract:${id}:${version+1}`),p_hash:digest(body)};
 }else if(action==='FINALIZE'){
  if(!can(principal,'EMPLOYMENT_CONTRACT_COMPANY_SIGN'))throw new Error('Forbidden');await finalizeContract(id);revalidatePath('/');return {success:'완료 PDF가 보관되었습니다.'};
 }else{
  if(action==='VIEWED'||action==='DECLINED'){if(!own)throw new Error('Forbidden');}else if(!can(principal,'EMPLOYMENT_CONTRACT_MANAGE'))throw new Error('Forbidden');
  if(!['VIEWED','DECLINED','READY_TO_SEND','SENT','CANCELLED'].includes(action))throw new Error('Invalid action');rpc='transition_employment_contract';args={...args,p_action:action};
  if(['CANCELLED','DECLINED'].includes(action)){const reason=String(form.get('reason')||'').trim();if(reason.length>2000)throw new Error('Invalid reason');rpc='transition_contract_with_reason';args={...args,p_reason:reason?encryptHr(reason,`contract:${id}:reason:${action}`):null};}
 }
 const {error}=await db.rpc(rpc,args);if(error)throw error;
 if(action==='COMPANY_SIGN'){try{await finalizeContract(id);}catch{revalidatePath('/');return {error:'회사 서명은 저장되었습니다. PDF 보관 재시도를 눌러 주세요.'};}}
 revalidatePath('/','layout');return {success:action==='SENT'?'내 계약 화면에 서명 요청을 등록했습니다.':`처리되었습니다. (${c.employee_snapshot.name})`};
 }catch{return {error:'처리하지 못했습니다. 권한·계약 버전을 확인하고 새로고침해 주세요.'};}
}
