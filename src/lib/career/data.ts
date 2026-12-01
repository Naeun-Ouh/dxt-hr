/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {notFound} from 'next/navigation';
import {currentEmployeeId,requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {isUuid} from '../employees/validation';
import {CAREER_FIELDS,PROFILE_FIELDS,type CareerProfile,type CareerRecord} from './types';
export type CareerPerson={id:string;name:string;title:string;company_email:string;hire_date:string;employment_status:string};
/** careerRows: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function careerRows<T>(table:string,columns:string,filter?:{key:string;id:string}){
 const db=await employeeClient(),rows:T[]=[];for(let offset=0;;offset+=500){let q=db.from(table).select(columns).order(table==='career_profile'?'employee_id':'id').range(offset,offset+499);if(filter)q=q.eq(filter.key,filter.id);const {data,error}=await q;if(error)throw new Error('커리어 정보를 불러오지 못했습니다.');rows.push(...data as T[]);if(data.length<500)return rows;}
}
/** careerWorkspace: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function careerWorkspace(employeeId?:string){
 const principal=await requireCapability('EMPLOYEE_ACCESS');const self=await currentEmployeeId();const id=employeeId||self;if(!id)return null;if(!isUuid(id))notFound();
 const db=await employeeClient();const access=await db.rpc('can_read_career',{p_employee:id});if(access.error||access.data!==true)notFound();
 const [careers,profiles,people,catalog]=await Promise.all([careerRows<CareerRecord>('career',CAREER_FIELDS,{key:'employee_id',id}),careerRows<CareerProfile>('career_profile',PROFILE_FIELDS,{key:'employee_id',id}),careerRows<CareerPerson>('employee','id,name,title,company_email,hire_date,employment_status',{key:'id',id}),db.rpc('project_catalog')]);if(catalog.error)throw new Error('프로젝트 목록을 불러오지 못했습니다.');if(!people[0])notFound();
 return {principal,self,person:people[0],careers:careers.toSorted((a,b)=>(b.start_date||'').localeCompare(a.start_date||'')||a.id.localeCompare(b.id)),profile:profiles[0]||null,projects:catalog.data as {id:string;name:string}[]};
}
/** careerAdminData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function careerAdminData(){const principal=await requireCapability('CAREER_PROFILE_READ');const [people,profiles,careers,catalog]=await Promise.all([careerRows<CareerPerson>('employee','id,name,title,company_email,hire_date,employment_status'),careerRows<CareerProfile>('career_profile',PROFILE_FIELDS),careerRows<CareerRecord>('career',CAREER_FIELDS),(await employeeClient()).rpc('project_catalog')]);if(catalog.error)throw new Error('프로젝트 목록을 불러오지 못했습니다.');return {principal,people,profiles,careers,projects:catalog.data as {id:string;name:string}[]};}
