/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 장비 보유·인계와 비밀 계정 정보.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ASSET_TYPES, ASSET_STATUSES, VaultKind, Asset, VaultEntry, ASSET_COLUMNS, VAULT_COLUMNS, ASSIGNMENT_COLUMNS의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 장비 보유·인계와 비밀 계정 정보: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export const ASSET_TYPES={NOTEBOOK:'노트북',DESKTOP:'데스크탑',MONITOR:'모니터',EXTERNAL_DRIVE:'외장하드'} as const;
export const ASSET_STATUSES={IN_USE:'사용중',AVAILABLE:'보유',REPAIR:'수리',LOST:'분실',DISPOSED:'폐기'} as const;
export type VaultKind='windows'|'account';
export interface Asset {id:string;type:keyof typeof ASSET_TYPES;manufacturer:string;model:string;serial_number:string;status:keyof typeof ASSET_STATUSES;current_holder_id:string|null;assigned_at:string|null;version:number}
export interface VaultEntry {id:string;kind:VaultKind;name:string;login_id:string;url:string;memo:string;device_asset_id:string|null;assigned_employee_id:string|null;key_suffix:string;version:number}
export const ASSET_COLUMNS='id,type,manufacturer,model,serial_number,status,current_holder_id,assigned_at,version';
export const VAULT_COLUMNS='id,kind,name,login_id,url,memo,device_asset_id,assigned_employee_id,key_suffix,version';
export const ASSIGNMENT_COLUMNS='id,asset_id,employee_id,assigned_at,returned_at,changed_by,state,asset_type,asset_model,serial_number,end_reason';
export const EVENT_COLUMNS='id,asset_id,previous_status,status,previous_holder_id,holder_id,actor_id,occurred_at,event_type,transfer_id';
/** vaultPath: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const vaultPath=(kind:VaultKind)=>kind==='windows'?'/admin/windows-licenses':'/admin/accounts';
/** manageCapability: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const manageCapability=(kind:VaultKind)=>kind==='windows'?'WINDOWS_MANAGE' as const:'ACCOUNT_MANAGE' as const;
/** revealCapability: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const revealCapability=(kind:VaultKind)=>kind==='windows'?'WINDOWS_KEY_REVEAL' as const:'ACCOUNT_PASSWORD_REVEAL' as const;

export interface AssetAssignment {
 id:string;asset_id:string;employee_id:string;assigned_at:string;returned_at:string|null;changed_by:string;
 state:'ACTIVE'|'RETURNED';asset_type:Asset['type'];asset_model:string;serial_number:string;end_reason:string|null;
}
export interface AssetTransfer {
 id:string;asset_id:string;assignment_id:string;sender_id:string;recipient_id:string;sender_name:string;recipient_name:string;
 asset_type:Asset['type'];asset_model:string;serial_number:string;handoff_date:string;memo:string;
 state:'PENDING'|'CONFIRMED'|'CANCELLED';requested_at:string;confirmed_at:string|null;cancelled_at:string|null;forced:boolean;
}
export const TRANSFER_COLUMNS='id,asset_id,assignment_id,sender_id,recipient_id,sender_name,recipient_name,asset_type,asset_model,serial_number,handoff_date,memo,state,requested_at,confirmed_at,cancelled_at,forced';
export const TRANSFER_STATES={PENDING:'인수 확인 대기',CONFIRMED:'인수 확인 완료',CANCELLED:'인계 취소'} as const;
export const ASSET_EVENTS:Record<string,string>={LEGACY_CHANGE:'기존 변경',REGISTERED:'등록',ASSIGNED:'지급',RETURNED:'반납',STATUS_CHANGED:'운영 상태 변경',TRANSFER_REQUESTED:'인계 등록',TRANSFER_CONFIRMED:'인수 확인',TRANSFER_CANCELLED:'인계 취소',ADMIN_CORRECTED:'관리자 보정'};
/** assignmentResult: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const assignmentResult=(reason:string|null)=>reason==='TRANSFER_CONFIRMED'?'인계 완료':reason==='ADMIN_CORRECTED'?'관리자 보정':reason==='RETURNED'?'반납':'종료 (기존 기록)';
