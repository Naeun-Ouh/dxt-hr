/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {randomUUID} from 'node:crypto';
import {currentPrincipal} from '@/lib/auth/access';
import {can} from '@/lib/permissions';
import {isUuid} from '@/lib/employees/validation';
import {employeeClient} from '@/lib/employees/data';
import {projectCommercial,commercialRows} from '@/lib/projects/commercial-data';
import {commercialWorkbook,previewCommercialWorkbook} from '@/lib/projects/commercial-excel';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
/** authorized: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
async function authorized(id:string){const p=await currentPrincipal();if(!p||!can(p,'PROJECT_MANAGE')||!isUuid(id))return false;const {data,error}=await (await employeeClient()).from('project').select('id').eq('id',id).maybeSingle();return !error&&!!data;}
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 try{const {id}=await params;if(!await authorized(id))return new Response('Not found',{status:404,headers});const [{contracts,months},rows,people]=await Promise.all([projectCommercial(id),commercialRows<{id:string;employee_id:string;role:string;start_date:string;end_date:string}>('project_assignment','id,employee_id,role,start_date,end_date',['project_id',id]),commercialRows<{id:string;name:string}>('employee','id,name')]);const assignments=rows.map(r=>({id:r.id,label:`${people?.find(p=>p.id===r.employee_id)?.name||'직원'} · ${r.role} · ${r.start_date}~${r.end_date}`}));const template=new URL(request.url).searchParams.get('template')==='1';const bytes=await commercialWorkbook(template?[]:contracts,template?[]:months,assignments);return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="project-${template?'template':'export'}.xlsx"`}});}catch{return new Response('Export unavailable',{status:400,headers});}
}
/** POST: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 try{const {id}=await params;if(!await authorized(id))return new Response('Not found',{status:404,headers});if(Number(request.headers.get('content-length'))>3*1024*1024)return Response.json({error:'Excel은 2MB 이하로 선택해 주세요.'},{status:400,headers});const form=await request.formData(),file=form.get('file');if(!(file instanceof File)||file.size>2*1024*1024)throw new Error('Excel은 2MB 이하로 선택해 주세요.');const preview=await previewCommercialWorkbook(Buffer.from(await file.arrayBuffer()),randomUUID);return Response.json(preview,{headers});}catch(e){return Response.json({error:e instanceof Error?e.message:'파일을 확인해 주세요.'},{status:400,headers});}
}
