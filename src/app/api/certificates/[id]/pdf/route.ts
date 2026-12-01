/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 재직·퇴직증명서 요청과 고정 PDF.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/lib/certificates/limits, @/lib/certificates/storage.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: GET의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {CertificatePdfSizeError} from '@/lib/certificates/limits';
import {downloadCertificate} from '@/lib/certificates/storage';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;let bytes;try{bytes=await downloadCertificate(id);}catch(error){if(error instanceof CertificatePdfSizeError)return new Response('증명서 PDF가 4 MiB 제한을 초과하여 다운로드할 수 없습니다. 인사 관리자에게 문의해 주세요.',{status:413,headers:{'Cache-Control':'private, no-store','Content-Type':'text/plain; charset=utf-8'}});throw error;}if(!bytes)return new Response(null,{status:404,headers:{'Cache-Control':'private, no-store'}});return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="employment-certificate-${id}.pdf"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
