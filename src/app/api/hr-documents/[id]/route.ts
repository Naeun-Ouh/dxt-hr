/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 비공개 인사서류.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 employee_hr_document, current_employee_id, access_hr_document.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: dynamic, GET의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 비공개 인사서류: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {currentPrincipal} from '@/lib/auth/access';
import {employeeClient} from '@/lib/employees/data';
import {can} from '@/lib/permissions';
import {isUuid} from '@/lib/employees/validation';
import {readHrObject} from '@/lib/hr-documents/storage';
export const dynamic='force-dynamic';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'",'Referrer-Policy':'no-referrer'};
 const denied=()=>new Response('Not found',{status:404,headers});
 try{
  const principal=await currentPrincipal(),{id}=await params;if(!principal||!isUuid(id))return denied();
  const client=await employeeClient();
  const {data:doc,error}=await client.from('employee_hr_document').select('id,employee_id,document_type,archived_at,filename,mime_type,storage_path,sha256,byte_size').eq('id',id).eq('ready',true).maybeSingle();
  if(error||!doc)return denied();
  if(!can(principal,'PRIVATE_HR_ACCESS')){const {data:own,error:identity}=await client.rpc('current_employee_id');if(identity||own!==doc.employee_id||doc.document_type==='OTHER_HR'||doc.archived_at)return denied();}
  const download=new URL(request.url).searchParams.get('download')==='1';
  const {error:audit}=await client.rpc('access_hr_document',{p_id:id,p_action:download?'DOWNLOAD':'VIEW'});if(audit)return denied();
  const bytes=await readHrObject(doc);
  return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':doc.mime_type,'Content-Disposition':`${download?'attachment':'inline'}; filename*=UTF-8''${encodeURIComponent(doc.filename)}`}});
 }catch{return denied();}
}
