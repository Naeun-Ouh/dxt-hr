/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type {ContractStatus} from './types';
export interface ContractEntry{id:string;name:string;email:string;status:ContractStatus;version:number;createdAt:string;sentAt:string|null;dueDate:string|null;companySignedAt:string|null}
/** seoulDate: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const seoulDate=(value:string)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
/** overdue: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const overdue=(row:Pick<ContractEntry,'status'|'dueDate'|'companySignedAt'>,today:string)=>Boolean(row.dueDate&&row.dueDate<today&&!row.companySignedAt&&['SENT','VIEWED','EMPLOYEE_SIGNED'].includes(row.status));
/** matchesContract: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function matchesContract(row:ContractEntry,filter:string,today:string,admin:boolean){
 if(!filter)return true;
 const groups:Record<string,string[]>={REVIEW:admin?['DRAFT','READY_TO_SEND']:['SENT','VIEWED'],SIGNING:['SENT','VIEWED'],COMPANY:['EMPLOYEE_SIGNED'],ARCHIVE:['COMPLETED'],PAST:['CANCELLED','DECLINED']};
 return filter==='OVERDUE'?overdue(row,today):groups[filter]?groups[filter].includes(row.status):row.status===filter;
}
