import 'server-only';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {CONTRACT_COLUMNS,MONTH_COLUMNS,DOCUMENT_COLUMNS,type ContractRow,type MonthRow,type ProjectDocument} from './commercial';
export async function commercialRows<T>(table:string,columns:string,filter?:[string,string]){
 await requireCapability('PROJECT_MANAGE');const client=await employeeClient(),rows:T[]=[];
 for(let offset=0;;offset+=500){let q=client.from(table).select(columns).order('id').range(offset,offset+499);if(filter)q=q.eq(...filter);const {data,error}=await q;if(error)throw new Error('프로젝트 계약 정보를 불러올 수 없습니다.');rows.push(...data as T[]);if(data.length<500)return rows;}
}
export async function projectCommercial(projectId:string){
 const contracts=await commercialRows<ContractRow>('project_contract',CONTRACT_COLUMNS,['project_id',projectId]);
 const client=await employeeClient();const assignments=await commercialRows<{id:string}>('project_assignment','id',['project_id',projectId]);
 const months:MonthRow[]=[],documents:ProjectDocument[]=[];
 // Bounded filter batches preserve RLS and avoid loading unrelated commercial rows.
 for(const [table,columns,field,ids,target] of [['assignment_month',MONTH_COLUMNS,'assignment_id',assignments.map(a=>a.id),months],['project_contract_document',DOCUMENT_COLUMNS,'contract_id',contracts.map(c=>c.id),documents]] as const){
 for(let start=0;start<ids.length;start+=64)for(let offset=0;;offset+=500){const {data,error}=await client.from(table).select(columns).in(field,ids.slice(start,start+64)).order('id').range(offset,offset+499);if(error)throw new Error('상업 정보를 불러올 수 없습니다.');(target as unknown[]).push(...data);if(data.length<500)break;}}
 return {contracts,months,documents};
}
