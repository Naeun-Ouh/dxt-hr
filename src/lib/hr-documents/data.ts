/**
 * [업무 안내 · Issue #67]
 * 직원별 비공개 인사서류: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {notFound} from 'next/navigation';
import {requireCapability} from '../auth/access';
import {can} from '../permissions';
import {employeeClient} from '../employees/data';
import {isUuid} from '../employees/validation';
import {DOCUMENT_COLUMNS,type HrDocument} from './types';
/** documentScope: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function documentScope(employeeId:string){
 const principal=await requireCapability('EMPLOYEE_ACCESS');
 if(!isUuid(employeeId))notFound();
 const client=await employeeClient(),manage=can(principal,'PRIVATE_HR_ACCESS');
 const {data:own,error}=await client.rpc('current_employee_id');
 if(!manage&&(error||own!==employeeId))notFound();
 return {client,manage};
}
/** hrDocuments: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function hrDocuments(employeeId:string,history=false){
 const {client,manage}=await documentScope(employeeId);
 if(history&&!manage)notFound();
 let query=client.from('employee_hr_document').select(DOCUMENT_COLUMNS).eq('employee_id',employeeId).eq('ready',true).order('uploaded_at',{ascending:false});
 if(!history)query=query.is('archived_at',null);
 if(!manage)query=query.neq('document_type','OTHER_HR');
 const {data,error}=await query;if(error)throw new Error('인사서류를 불러올 수 없습니다.');
 return {documents:data as HrDocument[],manage};
}
