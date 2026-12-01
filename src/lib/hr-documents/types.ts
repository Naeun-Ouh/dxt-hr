/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 비공개 인사서류.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: MAX_DOCUMENT_BYTES, DOCUMENT_SIZE_MESSAGE, DOCUMENT_TYPES, DocumentType, DOCUMENT_COLUMNS, HrDocument의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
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
