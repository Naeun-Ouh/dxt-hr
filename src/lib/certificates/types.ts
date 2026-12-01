/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 재직·퇴직증명서 요청과 고정 PDF.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: CERTIFICATE_COLUMNS, Certificate, certificateLabels의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const CERTIFICATE_COLUMNS='id,certificate_type,employee_id,purpose,note,language,status,requested_at,reviewed_at,reviewed_by,rejection_reason,snapshot,seal_id,issued_at,pdf_path,pdf_sha256';
export interface Certificate {certificate_type?:'EMPLOYMENT'|'RETIREMENT';id:string;employee_id:string;purpose:string;note:string;language:'KO';status:'REQUESTED'|'APPROVED'|'ISSUED'|'REJECTED'|'CANCELLED';requested_at:string;reviewed_at:string|null;reviewed_by:string|null;rejection_reason:string|null;snapshot:Record<string,string>|null;seal_id:string|null;issued_at:string|null;pdf_path:string|null;pdf_sha256:string|null}
export const certificateLabels:Record<Certificate['status'],string>={REQUESTED:'요청대기',APPROVED:'승인완료 · 발급 대기',ISSUED:'발급완료',REJECTED:'반려',CANCELLED:'취소'};
