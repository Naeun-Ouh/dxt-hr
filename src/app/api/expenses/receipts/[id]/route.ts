/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 expense_attachment, expense_claim, current_employee_id, expense-evidence.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: GET의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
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
