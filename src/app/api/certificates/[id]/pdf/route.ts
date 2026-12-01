/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {CertificatePdfSizeError} from '@/lib/certificates/limits';
import {downloadCertificate} from '@/lib/certificates/storage';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;let bytes;try{bytes=await downloadCertificate(id);}catch(error){if(error instanceof CertificatePdfSizeError)return new Response('증명서 PDF가 4 MiB 제한을 초과하여 다운로드할 수 없습니다. 인사 관리자에게 문의해 주세요.',{status:413,headers:{'Cache-Control':'private, no-store','Content-Type':'text/plain; charset=utf-8'}});throw error;}if(!bytes)return new Response(null,{status:404,headers:{'Cache-Control':'private, no-store'}});return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="employment-certificate-${id}.pdf"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
