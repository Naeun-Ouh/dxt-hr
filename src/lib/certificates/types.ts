/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const CERTIFICATE_COLUMNS='id,certificate_type,employee_id,purpose,note,language,status,requested_at,reviewed_at,reviewed_by,rejection_reason,snapshot,seal_id,issued_at,pdf_path,pdf_sha256';
export interface Certificate {certificate_type?:'EMPLOYMENT'|'RETIREMENT';id:string;employee_id:string;purpose:string;note:string;language:'KO';status:'REQUESTED'|'APPROVED'|'ISSUED'|'REJECTED'|'CANCELLED';requested_at:string;reviewed_at:string|null;reviewed_by:string|null;rejection_reason:string|null;snapshot:Record<string,string>|null;seal_id:string|null;issued_at:string|null;pdf_path:string|null;pdf_sha256:string|null}
export const certificateLabels:Record<Certificate['status'],string>={REQUESTED:'요청대기',APPROVED:'승인완료 · 발급 대기',ISSUED:'발급완료',REJECTED:'반려',CANCELLED:'취소'};
