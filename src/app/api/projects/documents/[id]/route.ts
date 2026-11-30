import {currentPrincipal} from '@/lib/auth/access';
import {can} from '@/lib/permissions';
import {isUuid} from '@/lib/employees/validation';
import {employeeClient} from '@/lib/employees/data';
import {readProjectObject} from '@/lib/projects/commercial-storage';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'",'Referrer-Policy':'no-referrer'};
 const denied=()=>new Response('Not found',{status:404,headers});
 try{const p=await currentPrincipal(),{id}=await params;if(!p||!can(p,'PROJECT_MANAGE')||!isUuid(id))return denied();const client=await employeeClient();const {data:doc,error}=await client.from('project_contract_document').select('filename,mime_type,byte_size,sha256,storage_path').eq('id',id).eq('ready',true).maybeSingle();if(error||!doc)return denied();const {error:audit}=await client.rpc('access_project_document',{p_id:id});if(audit)return denied();const bytes=await readProjectObject(doc);return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':doc.mime_type,'Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(doc.filename)}`}});}catch{return denied();}
}
