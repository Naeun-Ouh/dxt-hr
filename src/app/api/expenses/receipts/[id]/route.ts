/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { requireCapability } from '@/lib/auth/access';
import { employeeClient } from '@/lib/employees/data';
import { isUuid } from '@/lib/employees/validation';
import { can } from '@/lib/permissions';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
 const principal=await requireCapability('EMPLOYEE_ACCESS'),{id}=await params;
 const denied=()=>new Response('Not found',{status:404,headers:{'Cache-Control':'private, no-store'}});if(!isUuid(id))return denied();
 const client=await employeeClient();const {data:a,error}=await client.from('expense_attachment').select('id,claim_id,storage_path,filename,mime_type,ready').eq('id',id).maybeSingle();if(error||!a?.ready)return denied();
 const {data:claim}=await client.from('expense_claim').select('employee_id').eq('id',a.claim_id).maybeSingle();const {data:self}=await client.rpc('current_employee_id');
 if(!claim||(claim.employee_id!==self&&!can(principal,'EXPENSE_MANAGE')))return denied();
 // Proxy authenticated storage reads; no public or reusable signed receipt URLs.
 const {data,error:downloadError}=await client.storage.from('expense-evidence').download(a.storage_path);if(downloadError||!data)return denied();
 return new Response(data,{headers:{'Content-Type':a.mime_type,'Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(a.filename)}`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
