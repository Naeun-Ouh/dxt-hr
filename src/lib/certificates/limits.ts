/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
// Leave headroom below the hosted 4.5 MB buffered-response limit.
export const CERTIFICATE_PDF_MAX_BYTES=4*1024*1024;
export class CertificatePdfSizeError extends Error {
 constructor(){super('생성된 증명서 PDF가 4 MiB를 초과했습니다. 직인 이미지 크기와 발급 정보를 확인한 뒤 발급 재시도를 이용해 주세요.');this.name='CertificatePdfSizeError';}
}
/** assertCertificatePdfSize: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function assertCertificatePdfSize(size:number){if(!Number.isSafeInteger(size)||size<=0||size>CERTIFICATE_PDF_MAX_BYTES)throw new CertificatePdfSizeError();}
