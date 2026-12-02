/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: PURPOSES, Purpose, ACCOUNTS, CLAIM_COLUMNS, ITEM_COLUMNS, ATTACHMENT_COLUMNS, VEHICLE_COLUMNS, Claim의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const PURPOSES = { OVERTIME:'야근 식대', DINING:'회식', FUEL:'주유비', TOLL:'통행비', TAXI:'택시', TRAINING:'교육비', SUPPLIES:'소모품', OTHER:'기타' } as const;
export type Purpose = keyof typeof PURPOSES;
export const ACCOUNTS: Record<Purpose,string> = { OVERTIME:'복리후생비',DINING:'복리후생비',FUEL:'차량유지비',TOLL:'여비교통비',TAXI:'여비교통비',TRAINING:'교육훈련비',SUPPLIES:'소모품비',OTHER:'기타' };
export const CLAIM_COLUMNS='id,employee_id,usage_month,status,submitted_at,late_reason,locked_at,payment_date,version,created_at,updated_at,migration_batch_id,project_related,project_id';
export const ITEM_COLUMNS='id,claim_id,usage_date,expense_type,merchant,description,account_category,amount,evidence_type,payment_method,payment_card_id,payment_card_label,project_id,trip_context,notes,attachment_id,version,legacy_summary,import_filename,import_origin,imported_at,created_at,updated_at,legacy_source,raw_amount';
export const ATTACHMENT_COLUMNS='id,claim_id,storage_path,filename,mime_type,byte_size,ready,created_at';
export const VEHICLE_COLUMNS='item_id,kind,project_or_trip_name,origin,destination,one_way_amount,trip_count,calculated_total';
export type Claim = {id:string;employee_id:string;usage_month:string;status:'DRAFT'|'SUBMITTED'|'LOCKED'|'PAID'|'LEGACY';submitted_at:string|null;late_reason:string;locked_at:string|null;payment_date:string|null;version:number;migration_batch_id?:string|null;project_related?:boolean;project_id?:string|null};
export type Attendee = {employee_id:string;allocated_amount:number;item_id?:string};
export type Vehicle = {kind?:string;item_id?:string;project_or_trip_name:string;origin:string;destination:string;one_way_amount:number;trip_count:number;calculated_total?:number};
export type ItemInput = {id:string;version:number;usage_date:string;expense_type:Purpose;merchant:string;description:string;account_category:string;amount:number;evidence_type:string;payment_method:string;payment_card_id?:string|null;payment_card_label?:string|null;payment_card_error?:string;project_id:string|null;trip_context:string;notes:string;attachment_id:string;attendees:Attendee[];vehicle?:Vehicle;legacy_summary?:boolean;import_filename?:string;import_origin?:string;assignment_status?:'ASSIGNED'|'OUTSIDE'|'UNKNOWN'};
export type LegacyExpenseSource={rounding_policy?:'EXACT'|'HALF_UP'|'TRUNCATE'|'CEILING';zero_source?:boolean;original_evidence?:string;original_payment_method?:string|null;source_hash?:string;batch_id:string;source_key:string;source_file:string;source_sheet:string;source_row:number;original_date:string|null;date_precision:'DAY'|'MONTH'|'UNKNOWN';original_amount:string;original_account:string;review_status:'REVIEW';evidence_status:'UNVERIFIED';payment_status:'UNVERIFIED';reasons:string[];vehicles:Record<string,unknown>[]};
export type Item = ItemInput & {claim_id:string;imported_at?:string;legacy_source?:LegacyExpenseSource|null;raw_amount?:number|null};
export type Attachment = {id:string;claim_id:string;storage_path:string;filename:string;mime_type:string;byte_size:number;ready:boolean};
export type Problem = {severity:'ERROR'|'WARNING';code:string;message:string;field?:string;origin?:string};
export type Preview = {filename:string;month:string;items:ItemInput[];problems:Problem[]};
export type ExpenseState = {error?:string;preview?:Preview};
export const STATUS = {DRAFT:'작성중',SUBMITTED:'제출완료',LOCKED:'잠금',PAID:'지급완료',LEGACY:'과거 이관 · 지급 미확인'};

export type PaymentCard={id:string;employee_id:string;issuer:string;nickname:string;last4:string;active:boolean;version:number};
export const CARD_COLUMNS='id,employee_id,issuer,nickname,last4,active,version,created_at,updated_at';
