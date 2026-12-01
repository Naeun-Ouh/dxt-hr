/**
 * [업무 안내 · Issue #67]
 * 직원별 비공개 인사서류: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const MAX_DOCUMENT_BYTES=4*1024*1024;
export const DOCUMENT_SIZE_MESSAGE='파일당 최대 4 MiB (4,194,304바이트)입니다. 파일 용량을 줄여 다시 선택해 주세요.';
export const DOCUMENT_TYPES = {BANKBOOK_COPY:'통장사본',RESIDENT_REGISTRATION_COPY:'주민등록등본',RESUME:'이력서',OTHER_HR:'기타 인사서류'} as const;
export type DocumentType=keyof typeof DOCUMENT_TYPES;
export const DOCUMENT_COLUMNS='id,employee_id,document_type,filename,mime_type,byte_size,sha256,issued_date,expires_at,version,uploaded_at,archived_at';
export interface HrDocument {id:string;employee_id:string;document_type:DocumentType;filename:string;mime_type:string;byte_size:number;sha256:string;issued_date:string|null;expires_at:string|null;version:number;uploaded_at:string;archived_at:string|null}
