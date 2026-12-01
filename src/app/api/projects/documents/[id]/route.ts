/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {currentPrincipal} from '@/lib/auth/access';
import {can} from '@/lib/permissions';
import {isUuid} from '@/lib/employees/validation';
import {employeeClient} from '@/lib/employees/data';
import {readProjectObject} from '@/lib/projects/commercial-storage';
export const dynamic='force-dynamic';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'",'Referrer-Policy':'no-referrer'};
 const denied=()=>new Response('Not found',{status:404,headers});
 try{const p=await currentPrincipal(),{id}=await params;if(!p||!can(p,'PROJECT_MANAGE')||!isUuid(id))return denied();const client=await employeeClient();const {data:doc,error}=await client.from('project_contract_document').select('filename,mime_type,byte_size,sha256,storage_path').eq('id',id).eq('ready',true).maybeSingle();if(error||!doc)return denied();const {error:audit}=await client.rpc('access_project_document',{p_id:id});if(audit)return denied();const bytes=await readProjectObject(doc);return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':doc.mime_type,'Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(doc.filename)}`}});}catch{return denied();}
}
