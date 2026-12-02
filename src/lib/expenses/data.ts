/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 current_employee_id, expense_account_category, own_project_catalog.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: expenseRows, expenseData, expenseDetail, expenseMutationSession, expenseOptions, ownPaymentCards, ownRoutePresets, expenseMigrationBatches의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import { expenseBatchPages } from './batch-pages';
import { notFound } from 'next/navigation';
import { currentEmployeeId, requireCapability } from '../auth/access';
import { employeeClient } from '../employees/data';
import { isUuid } from '../employees/validation';
import { can } from '../permissions';
import { editable } from './validation';
type ExpenseClient=Awaited<ReturnType<typeof employeeClient>>;
import { CARD_COLUMNS, type PaymentCard, ATTACHMENT_COLUMNS, CLAIM_COLUMNS, ITEM_COLUMNS, VEHICLE_COLUMNS, type Attachment, type Attendee, type Claim, type Item, type Vehicle } from './types';
/** expenseRows: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function expenseRows<T>(table:string,columns:string,filters:Record<string,string>={}) {
 return rowsWithClient<T>(await employeeClient(),table,columns,filters);
}
/** rowsWithClient: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function rowsWithClient<T>(client:ExpenseClient,table:string,columns:string,filters:Record<string,string>={}) {
 const rows:T[]=[];
 for(let offset=0;;offset+=500){let request=client.from(table).select(columns).order(table==='expense_attendee'||table==='vehicle_travel_detail'?'item_id':'id').range(offset,offset+499);for(const [key,value]of Object.entries(filters))request=request.eq(key,value);const {data,error}=await request;if(error)throw new Error('Expense service unavailable');rows.push(...data as T[]);if(data.length<500)return rows;}
}
/** relatedRows: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function relatedRows<T>(table:string,columns:string,key:'item_id'|'claim_id',ids:string[],client?:ExpenseClient) {
 const db=client||await employeeClient();
 return expenseBatchPages<T>(ids,async(batch,from,to)=>{
  let query=db.from(table).select(columns).in(key,batch).order(key);
  // Stable composite order is essential when an attendee batch crosses a page boundary.
  query=query.order(table==='expense_attendee'?'employee_id':table==='vehicle_travel_detail'?'item_id':'id');
  const {data,error}=await query.range(from,to);
  if(error)throw new Error('Expense detail unavailable');return data as T[];
 });
}
/** children: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function children<T>(table:'expense_attendee'|'vehicle_travel_detail',columns:string,ids:string[]) {
 return relatedRows<T>(table,columns,'item_id',ids);
}
/** expenseData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function expenseData(admin=false,scope:{month?:string;employee?:string;attachments?:boolean;vehicles?:boolean}={}) {
 const principal=await requireCapability(admin?'EXPENSE_MANAGE':'EMPLOYEE_ACCESS');
 const selfId=await currentEmployeeId(),filters:Record<string,string>={};
 if(scope.month){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(scope.month))notFound();filters.usage_month=scope.month+'-01';}
 if(!admin){if(selfId)filters.employee_id=selfId;}
 else if(scope.employee){if(!isUuid(scope.employee))notFound();filters.employee_id=scope.employee;}
 const claims=admin||selfId?await expenseRows<Claim>('expense_claim',CLAIM_COLUMNS,filters):[];
 const ids=claims.map(c=>c.id);
 const [items,attachments]=await Promise.all([
  relatedRows<Item>('expense_item',ITEM_COLUMNS,'claim_id',ids),
  scope.attachments===false?Promise.resolve([] as Attachment[]):relatedRows<Attachment>('expense_attachment',ATTACHMENT_COLUMNS,'claim_id',ids),
 ]);
 const [attendees,vehicles]=await Promise.all([
  children<Attendee>('expense_attendee','item_id,employee_id,allocated_amount',items.map(i=>i.id)),
  scope.vehicles?children<Vehicle>('vehicle_travel_detail',VEHICLE_COLUMNS,items.map(i=>i.id)):Promise.resolve([] as Vehicle[]),
 ]);
 const grouped=new Map<string,Attendee[]>();for(const a of attendees){if(!a.item_id)continue;const list=grouped.get(a.item_id)||[];list.push(a);grouped.set(a.item_id,list);}
 const vehicleMap=new Map(vehicles.map(v=>[v.item_id,v]));
 for(const item of items){item.attendees=grouped.get(item.id)||[];if(scope.vehicles)item.vehicle=vehicleMap.get(item.id);}
 return {principal,selfId,claims,items,attachments};
}
/** expenseDetail: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function expenseDetail(id:string,admin=false) {
 const principal=await requireCapability(admin?'EXPENSE_MANAGE':'EMPLOYEE_ACCESS');
 if(admin&&!can(principal,'EXPENSE_MANAGE'))notFound();
 return detailWithClient(await employeeClient(),await currentEmployeeId(),id,admin);
}
/** detailWithClient: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function detailWithClient(client:ExpenseClient,selfId:string|null,id:string,admin=false) {
 if(!isUuid(id))notFound();
 const claims=await rowsWithClient<Claim>(client,'expense_claim',CLAIM_COLUMNS,{id});const claim=claims[0];
 if(!claim||(!admin&&claim.employee_id!==selfId))notFound();
 const [items,attachments]=await Promise.all([rowsWithClient<Item>(client,'expense_item',ITEM_COLUMNS,{claim_id:id}),rowsWithClient<Attachment>(client,'expense_attachment',ATTACHMENT_COLUMNS,{claim_id:id})]);
 const [attendees,vehicles]=await Promise.all([relatedRows<Attendee>('expense_attendee','item_id,employee_id,allocated_amount','item_id',items.map(i=>i.id),client),relatedRows<Vehicle>('vehicle_travel_detail',VEHICLE_COLUMNS,'item_id',items.map(i=>i.id),client)]);
 for(const item of items){item.attendees=attendees.filter(a=>a.item_id===item.id);item.vehicle=vehicles.find(v=>v.item_id===item.id);}
 const {data:statuses,error:statusError}=await client.rpc('expense_assignment_status',{p_claim:id});if(statusError)throw new Error('투입 확인을 불러올 수 없습니다.');
 for(const item of items)item.assignment_status=statuses?.find((r:{item_id:string})=>r.item_id===item.id)?.status||'UNKNOWN';
 return {claim,items,attachments};
}
// A new server-local closure per action; never cached or accepted from the caller.
// RLS and mutation RPCs still recheck current membership, ownership and lock/version.
/** expenseMutationSession: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function expenseMutationSession() {
 await requireCapability('EMPLOYEE_ACCESS');
 const client=await employeeClient();
 const identity=Promise.resolve(client.rpc('current_employee_id'));
 async function employee(){const {data,error}=await identity;if(error||!data)throw new Error('직원 계정 연결이 필요합니다.');return data as string;}
 return {
  client,
  ready:employee,
  async ownClaim(id:string){
   const self=await employee();
   if(!isUuid(id))throw new Error('경비를 찾을 수 없습니다.');
   const claims=await rowsWithClient<Claim>(client,'expense_claim',CLAIM_COLUMNS,{id,employee_id:self});
   if(!claims[0]||!editable(claims[0]))throw new Error('수정 가능한 본인 경비가 아닙니다.');return claims[0];
  },
  cards:async()=>rowsWithClient<PaymentCard>(client,'expense_payment_card',CARD_COLUMNS,{employee_id:await employee()}),
  detail:async(id:string)=>detailWithClient(client,await employee(),id),
 };
}
/** expenseOptions: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function expenseOptions() {
 await requireCapability('EMPLOYEE_ACCESS');const client=await employeeClient();
 const [selfId,employees,accountResult]=await Promise.all([
  currentEmployeeId(),
  expenseRows<{id:string;name:string;company_email:string;employment_status:string}>('employee','id,name,company_email,employment_status'),
  client.from('expense_account_category').select('name,position').order('position'),
 ]);
 if(accountResult.error)throw new Error('Expense categories unavailable');
 const {data:projects,error:projectError}=await client.rpc('expense_project_options');
 if(projectError)throw new Error('Expense projects unavailable');
 return {employees,projects:projects as import('./project-set').ExpenseProject[],accounts:accountResult.data.map(a=>a.name as string),selfId};
}

/** ownPaymentCards: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function ownPaymentCards():Promise<PaymentCard[]> {
 await requireCapability('EMPLOYEE_ACCESS');
 const self=await currentEmployeeId();
 if(!self)throw new Error('직원 계정 연결이 필요합니다.');
 return expenseRows<PaymentCard>('expense_payment_card',CARD_COLUMNS,{employee_id:self});
}

/** ownRoutePresets: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function ownRoutePresets(){
 await requireCapability('EMPLOYEE_ACCESS');
 const self=await currentEmployeeId();
 if(!self)throw new Error('직원 계정 연결이 필요합니다.');
 return expenseRows<import('./routes').RoutePreset>('expense_route_preset','id,employee_id,origin,destination,alias,fuel_amount,toll_amount,active,version',{employee_id:self});
}

/** expenseMigrationBatches: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function expenseMigrationBatches(){
 await requireCapability('EXPENSE_MANAGE');
 return expenseRows<{id:string;source_hash:string;applied_at:string;rolled_back_at:string|null;reason:string}>('expense_migration_batch','id,source_hash,applied_at,rolled_back_at,reason');
}
