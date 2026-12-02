/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 current_employee_id, reserve_expense_attachment, expense-evidence, finish_expense_attachment, remove_expense_attachment, expense_item, ensure_expense_claim, save_expense_items, expense_dining_available, save_expense_grid, expense_attachment, submit_expense_claim, save_expense_payment_card, save_expense_route_preset.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: saveExpense, changeExpenseStatus, importExpenses, saveExpenseGrid, previewExpenseGrid, uploadExpenseAttachments, removeExpenseAttachment, submitExpenseGrid의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import { writableItem } from '@/lib/expenses/grid';
import {checkExpenseUpload} from '@/lib/expenses/transport';
import {routeValues} from '@/lib/expenses/routes';
import { cardValues } from '@/lib/expenses/cards';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireCapability } from '@/lib/auth/access';
import { employeeClient } from '@/lib/employees/data';
import { isUuid, versionFrom } from '@/lib/employees/validation';
import { expenseMutationSession, expenseDetail, expenseOptions, expenseRows, ownPaymentCards, ownRoutePresets } from '@/lib/expenses/data';
import { CLAIM_COLUMNS, type Claim, type ExpenseState, type ItemInput } from '@/lib/expenses/types';
import { claimProblems, editable, fromForm, itemProblems } from '@/lib/expenses/validation';
import { parseWorkbook } from '@/lib/expenses/workbook';
/** failure: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function failure(e:unknown):ExpenseState {
 const code=e&&typeof e==='object'&&'code'in e?e.code:'';
 if(e&&typeof e==='object'&&'message'in e&&e.message==='LAST_READY_EVIDENCE')return {error:'제출한 경비의 마지막 증빙은 삭제할 수 없습니다. 새 증빙 업로드를 완료한 뒤 삭제해 주세요.'};
 return {error:code==='40001'?'다른 변경이 있습니다. 새로고침 후 다시 시도해 주세요.':e instanceof Error?e.message:'저장할 수 없습니다. 권한·잠금 상태·참석자의 남은 월 한도를 확인해 주세요.'};
}
/** ownClaim: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function ownClaim(id:string) {
 if(!isUuid(id))throw new Error('경비를 찾을 수 없습니다.');
 const client=await employeeClient();const {data:self,error}=await client.rpc('current_employee_id');if(error||!self)throw new Error('직원 계정 연결이 필요합니다.');
 const claims=await expenseRows<Claim>('expense_claim',CLAIM_COLUMNS,{id,employee_id:self});if(!claims[0]||!editable(claims[0]))throw new Error('수정 가능한 본인 경비가 아닙니다.');return claims[0];
}
/** receiptFile: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function receiptFile(file:FormDataEntryValue|null) {
 if(!(file instanceof File)||!file.size)return null;
 if(file.size>4194304||file.name.length>200||!['application/pdf','image/png','image/jpeg'].includes(file.type))throw new Error('증빙은 4 MiB 이하 PDF, PNG, JPG 파일로 첨부해 주세요.');
 const bytes=Buffer.from(await file.arrayBuffer());
 const valid=file.type==='application/pdf'?bytes.subarray(0,5).toString()==='%PDF-':file.type==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(!valid)throw new Error('증빙 파일 형식을 확인해 주세요.');return {file,bytes};
}
/** attach: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function attach(claimId:string,receipt:NonNullable<Awaited<ReturnType<typeof receiptFile>>>) {
 await ownClaim(claimId);const client=await employeeClient();const {file,bytes}=receipt;
 const {data:id,error}=await client.rpc('reserve_expense_attachment',{p_claim:claimId,p_filename:file.name,p_mime:file.type,p_size:file.size});if(error)throw error;
 try {
  const {error:uploadError}=await client.storage.from('expense-evidence').upload(`${claimId}/${id}`,bytes,{contentType:file.type,upsert:false});if(uploadError)throw new Error('증빙 업로드에 실패했습니다. 다시 시도해 주세요.');
  const {error:finishError}=await client.rpc('finish_expense_attachment',{p_id:id});if(finishError)throw finishError;return id as string;
 }catch(e){await client.rpc('remove_expense_attachment',{p_claim:claimId,p_id:id});throw e;}

}
/** saveExpense: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function saveExpense(claimId:string|null,itemId:string|null,_state:ExpenseState,form:FormData):Promise<ExpenseState> {
 await requireCapability('EMPLOYEE_ACCESS');let target=claimId;
 try {
  checkExpenseUpload(form);
  if(form.has('employee_id')||form.has('user_id'))throw new Error('제출자 변경은 허용되지 않습니다.');
  const item=fromForm(form),reason=String(form.get('late_reason')||'').trim();item.id=itemId||randomUUID();item.version=versionFrom(form);
  if((itemId&&(!isUuid(itemId)||item.version<1))||(!itemId&&item.version!==0))throw new Error('입력값을 확인해 주세요.');
  const problems=[...itemProblems(item),...claimProblems(item.usage_date.slice(0,7),reason)];
  if(problems.some(p=>p.severity==='ERROR'))return {error:problems.filter(p=>p.severity==='ERROR').map(p=>p.message).join(' ')};
  const receipt=await receiptFile(form.get('receipt'));if(!receipt&&!item.attachment_id)throw new Error('영수증 또는 증빙을 첨부해 주세요.');
  const client=await employeeClient();
  if(target){const c=await ownClaim(target);if(c.usage_month.slice(0,7)!==item.usage_date.slice(0,7))throw new Error('사용월은 변경할 수 없습니다.');if(itemId){const {data:found}=await client.from('expense_item').select('id').eq('id',itemId).eq('claim_id',target).maybeSingle();if(!found)throw new Error('경비를 찾을 수 없습니다.');}}
  else {const {data,error}=await client.rpc('ensure_expense_claim',{p_month:item.usage_date.slice(0,7)+'-01'});if(error)throw error;target=data as string;}
  await ownClaim(target!);if(receipt)item.attachment_id=await attach(target!,receipt);
  const {error}=await client.rpc('save_expense_items',{p_claim:target,p_items:[item],p_reason:reason});if(error)throw error;
 }catch(e){return failure(e);}
 revalidatePath('/expenses');revalidatePath('/expenses/[id]','page');revalidatePath('/admin/expenses');revalidatePath('/admin/expenses/[id]','page');revalidatePath('/');revalidatePath('/me');redirect(`/expenses/${target}?saved=1`);
}
/** changeExpenseStatus: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function changeExpenseStatus(claimId:string,action:string,_state:ExpenseState,form:FormData):Promise<ExpenseState> {
 await requireCapability(action==='SUBMIT'?'EMPLOYEE_ACCESS':'EXPENSE_MANAGE');
 try {
  if(!isUuid(claimId)||!['SUBMIT','LOCK','PAY'].includes(action))throw new Error('요청을 확인해 주세요.');
  const client=await employeeClient();if(action==='SUBMIT')await ownClaim(claimId);
  const {error}=await client.rpc(action==='SUBMIT'?'submit_expense_claim':'manage_expense_claim',action==='SUBMIT'?{p_claim:claimId,p_version:versionFrom(form),p_reason:String(form.get('late_reason')||'').trim()}:{p_claim:claimId,p_version:versionFrom(form),p_action:action});if(error)throw error;
 }catch(e){return failure(e);}
 revalidatePath('/expenses');revalidatePath('/expenses/[id]','page');revalidatePath('/admin/expenses');revalidatePath('/admin/expenses/[id]','page');revalidatePath('/');revalidatePath('/me');redirect(`${action==='SUBMIT'?'/expenses':'/admin/expenses'}/${claimId}?saved=1`);
}
/** importExpenses: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function importExpenses(_state:ExpenseState,form:FormData):Promise<ExpenseState> {
 await requireCapability('EMPLOYEE_ACCESS');let target:string|null=null;
 try {
  checkExpenseUpload(form);
  if(form.has('employee_id')||form.has('items'))throw new Error('원본 Excel 파일로 검증해 주세요.');
  const file=form.get('workbook'),month=String(form.get('month')||''),reason=String(form.get('late_reason')||'').trim();
  if(!(file instanceof File)||!file.size||file.size>4194304||!file.name.toLowerCase().endsWith('.xlsx')||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('사용월과 4 MiB 이하 xlsx 파일을 선택해 주세요.');
  const options=await expenseOptions();if(!options.selfId)throw new Error('직원 계정 연결이 필요합니다.');
  const preview=await parseWorkbook(Buffer.from(await file.arrayBuffer()),file.name,month,String(form.get('vehicle_date')||''),options.employees.filter(e=>e.employment_status==='ACTIVE'),await ownPaymentCards());
  preview.problems.push(...claimProblems(month,reason));
  const receipt=await receiptFile(form.get('receipt'));if(!receipt)preview.problems.push({severity:'ERROR',code:'EVIDENCE',message:'전체 경비의 영수증·지도·통행료 증빙을 PDF 또는 이미지로 첨부해 주세요.'});
  const client=await employeeClient();const claims=await expenseRows<Claim>('expense_claim',CLAIM_COLUMNS,{employee_id:options.selfId,usage_month:month+'-01'});
  if(claims[0]){if(!editable(claims[0]))preview.problems.push({severity:'ERROR',code:'LOCKED',message:'지급 기간이 잠겨 있어 등록할 수 없습니다.'});const detail=await expenseDetail(claims[0].id);for(const i of preview.items)preview.problems.push(...itemProblems(i,detail.items).filter(p=>p.code==='DUPLICATE'));}
  if(!preview.problems.some(p=>p.severity==='ERROR')) {
   const {data:available,error:availabilityError}=await client.rpc('expense_dining_available',{p_month:month+'-01',p_items:preview.items});
   if(availabilityError||available!==true)preview.problems.push({severity:'ERROR',code:'DINING_ALLOWANCE',message:'참석자의 남은 월 한도를 초과했습니다. 한도 사용액을 확인해 주세요.'});
  }
  if(form.get('intent')!=='register'||preview.problems.some(p=>p.severity==='ERROR'))return {preview};
  const {data,error}=await client.rpc('ensure_expense_claim',{p_month:month+'-01'});if(error)throw error;target=data as string;await ownClaim(target);
  const attachmentId=await attach(target,receipt!);const items:ItemInput[]=preview.items.map(i=>({...writableItem(i),attachment_id:attachmentId}));
  const {error:saveError}=await client.rpc('save_expense_items',{p_claim:target,p_items:items,p_reason:reason});if(saveError)return {...failure(saveError),preview};
 }catch(e){return failure(e);}
 revalidatePath('/expenses');revalidatePath('/expenses/[id]','page');revalidatePath('/admin/expenses');revalidatePath('/admin/expenses/[id]','page');revalidatePath('/');revalidatePath('/me');redirect(`/expenses/${target}?saved=1`);
}

// Grid mutations reauthorize on every invocation; the database repeats ownership/version checks.
/** saveExpenseGrid: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function saveExpenseGrid(payload:string) {
 const session=await expenseMutationSession();
 try {
  await session.ready();
  if(payload.length>1500000)throw new Error('입력 데이터가 너무 큽니다.');
  const value=JSON.parse(payload);
  if(!value||Object.keys(value).some(k=>!['claimId','month','version','items','deleted','reason','projectRelated','projectId'].includes(k))||!/^\d{4}-(0[1-9]|1[0-2])$/.test(value.month)||!Number.isInteger(value.version)||value.version<0||typeof value.reason!=='string'||value.reason.length>2000||!Array.isArray(value.items)||value.items.length>500||!Array.isArray(value.deleted)||value.deleted.length>500)throw new Error('일괄 저장 형식을 확인해 주세요.');
  const claim=value.claimId?await session.ownClaim(value.claimId):null;
  if(typeof value.projectRelated!=='boolean'||value.projectRelated!==!!value.projectId||value.projectId&&!isUuid(value.projectId))throw new Error('Set 프로젝트 선택을 확인하세요.');
  if(value.projectId&&value.projectId!==claim?.project_id){const {data,error}=await session.client.rpc('expense_project_options');if(error||!data?.some((p:{id:string})=>p.id===value.projectId))throw new Error('공개 프로젝트를 선택하세요.');}
  const {gridProblems}=await import('@/lib/expenses/grid');
  const keys=['id','version','usage_date','expense_type','merchant','description','account_category','amount','evidence_type','payment_method','payment_card_id','project_id','trip_context','notes','attachment_id','attendees','vehicle','legacy_summary','import_filename','import_origin'];
  for(const row of value.items){if(!row||Object.keys(row).some(k=>!keys.includes(k))||!isUuid(row.id)||!Number.isInteger(row.version)||row.version<0||!Array.isArray(row.attendees)||['usage_date','merchant','description','account_category','notes','trip_context'].some(k=>typeof row[k]!=='string'))throw new Error('행 입력 형식을 확인해 주세요.');}
  const cards=value.items.some((row:ItemInput)=>row.payment_card_id)?await session.cards():[];
  for(const row of value.items)if(row.payment_card_id&&!cards.some(c=>c.id===row.payment_card_id&&c.active))throw new Error('본인의 활성 카드를 선택해 주세요. 비활성 카드는 새 저장에 사용할 수 없습니다.');
  const errors=[...claimProblems(value.month,value.reason),...value.items.flatMap((r:ItemInput)=>gridProblems(r,value.items,value.month))].filter(p=>p.severity==='ERROR');
  if(errors.length)throw new Error(errors.map(p=>p.message).join(' '));
  const {data:id,error}=await session.client.rpc('save_expense_set',{p_related:value.projectRelated,p_project:value.projectId||null,p_claim:value.claimId||null,p_month:value.month+'-01',p_version:value.version,p_items:value.items,p_deleted:value.deleted,p_reason:value.reason});if(error)throw error;
  revalidatePath('/expenses');return {detail:await session.detail(id)};
 }catch(e){return failure(e);}
}
/** previewExpenseGrid: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function previewExpenseGrid(form:FormData) {
 await requireCapability('EMPLOYEE_ACCESS');
 try{
  checkExpenseUpload(form);
  const file=form.get('workbook'),month=String(form.get('month')||'');
  if(!(file instanceof File)||file.size>4194304||(!file.name.toLowerCase().endsWith('.xlsx')||file.name.length>200)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('귀속월과 4 MiB 이하 xlsx 파일을 확인해 주세요.');
  const options=await expenseOptions();
  return {preview:await parseWorkbook(Buffer.from(await file.arrayBuffer()),file.name,month,String(form.get('vehicle_date')||''),options.employees.filter(e=>e.employment_status==='ACTIVE'),await ownPaymentCards())};
 }catch(e){return failure(e);}
}
/** uploadExpenseAttachments: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function uploadExpenseAttachments(claimId:string,form:FormData) {
 await requireCapability('EMPLOYEE_ACCESS');
 try {
  await ownClaim(claimId);
  if([...form.keys()].some(k=>k!=='files'))throw new Error('파일 요청 형식을 확인해 주세요.');
  const files=form.getAll('files');
  if(!files.length||files.length>20||files.some(f=>!(f instanceof File))||files.reduce((n,f)=>n+(f as File).size,0)>4194304)throw new Error('한 요청은 4 MiB 이하입니다. 파일별 최대 4 MiB, 월별 최대 20개·100MB입니다.');
  const results:{name:string;ok:boolean;error?:string}[]=[];
  for(const entry of files){
   try{const receipt=await receiptFile(entry);if(!receipt)throw new Error('빈 파일은 업로드할 수 없습니다.');await attach(claimId,receipt);results.push({name:(entry as File).name,ok:true});}
   catch(e){results.push({name:(entry as File).name,ok:false,error:failure(e).error});}
  }
  const detail=await expenseDetail(claimId);revalidatePath('/expenses');return {attachments:detail.attachments,results};
 }catch(e){return failure(e);}
}
/** removeExpenseAttachment: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function removeExpenseAttachment(claimId:string,id:string) {
 await requireCapability('EMPLOYEE_ACCESS');
 try {
  await ownClaim(claimId);if(!isUuid(id))throw new Error('첨부파일을 찾을 수 없습니다.');
  const client=await employeeClient();const {data:a}=await client.from('expense_attachment').select('id').eq('id',id).eq('claim_id',claimId).maybeSingle();
  if(!a)throw new Error('첨부파일을 찾을 수 없습니다.');
  const {error}=await client.rpc('remove_expense_attachment',{p_claim:claimId,p_id:id});if(error)throw error;
  revalidatePath('/expenses');return {attachments:(await expenseDetail(claimId)).attachments};
 }catch(e){return failure(e);}
}
/** submitExpenseGrid: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function submitExpenseGrid(claimId:string,version:number,reason:string) {
 await requireCapability('EMPLOYEE_ACCESS');
 try{
  await ownClaim(claimId);const detail=await expenseDetail(claimId);
  const problems=[...claimProblems(detail.claim.usage_month,reason),...detail.items.flatMap(i=>itemProblems(i,detail.items))];
  if(problems.some(p=>p.severity==='ERROR'))throw new Error(problems.filter(p=>p.severity==='ERROR').map(p=>p.message).join(' '));
  if(!detail.attachments.some(a=>a.ready))throw new Error('월별 첨부파일을 최소 1개 업로드해 주세요.');
  const {error}=await(await employeeClient()).rpc('submit_expense_claim',{p_claim:claimId,p_version:version,p_reason:reason});if(error)throw error;
  revalidatePath('/expenses');return {detail:await expenseDetail(claimId)};
 }catch(e){return failure(e);}
}

/** savePaymentCard: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function savePaymentCard(id:string|null,version:number,value:unknown) {
 await requireCapability('EMPLOYEE_ACCESS');
 try {
  const values=cardValues(value);
  if((id&&!isUuid(id))||!Number.isInteger(version)||version<0)throw new Error('카드 요청을 확인해 주세요.');
  const cards=await ownPaymentCards();
  if(id&&!cards.some(c=>c.id===id))throw new Error('본인의 카드만 수정할 수 있습니다.');
  const {error}=await(await employeeClient()).rpc('save_expense_payment_card',{p_id:id,p_version:version,p_values:values});
  if(error)throw error;
  revalidatePath('/expenses');return {cards:await ownPaymentCards()};
 }catch(e){return failure(e);}
}

/** saveRoutePreset: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function saveRoutePreset(id:string|null,version:number,value:unknown){
 await requireCapability('EMPLOYEE_ACCESS');
 try{
  const values=routeValues(value);
  if((id&&!isUuid(id))||!Number.isInteger(version)||version<0)throw new Error('경로 요청을 확인해 주세요.');
  const routes=await ownRoutePresets();if(id&&!routes.some(r=>r.id===id))throw new Error('본인의 경로만 수정할 수 있습니다.');
  const {error}=await(await employeeClient()).rpc('save_expense_route_preset',{p_id:id,p_version:version,p_values:values});if(error)throw error;
  revalidatePath('/expenses');return {routes:await ownRoutePresets()};
 }catch(e){return failure(e);}
}
