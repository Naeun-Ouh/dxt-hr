/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 장비 보유·인계와 비밀 계정 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 asset, current_employee_id, vault_entry, employee, asset_assignment, asset_transfer.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: assets, assetRecord, vaultEntries, assetEmployees, myAssetRecords, transferRecipients, employeeAssets의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 장비 보유·인계와 비밀 계정 정보: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import { notFound } from 'next/navigation';
import { requireCapability } from '../auth/access';
import { employeeClient } from '../employees/data';
import { isUuid } from '../employees/validation';
import { ASSET_COLUMNS,ASSIGNMENT_COLUMNS,TRANSFER_COLUMNS,type AssetAssignment,type AssetTransfer,VAULT_COLUMNS,manageCapability,vaultPath,type Asset,type VaultEntry,type VaultKind } from './types';
/** assets: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function assets(own=false):Promise<Asset[]>{
 await requireCapability(own?'EMPLOYEE_ACCESS':'ASSET_MANAGE',own?'/assets/me':'/admin/assets');
 const db=await employeeClient();let request=db.from('asset').select(ASSET_COLUMNS).order('serial_number');
 if(own){const {data,error}=await db.rpc('current_employee_id');if(error)throw new Error('장비 정보를 불러오지 못했습니다.');if(!data)return [];request=request.eq('current_holder_id',data);}
 const {data,error}=await request;if(error)throw new Error('장비 정보를 불러오지 못했습니다.');return data as Asset[];
}
/** assetRecord: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function assetRecord(id:string,own=false){if(!isUuid(id))notFound();const found=(await assets(own)).find(a=>a.id===id);if(!found)notFound();return found;}
/** vaultEntries: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function vaultEntries(kind:VaultKind):Promise<VaultEntry[]>{await requireCapability(manageCapability(kind),vaultPath(kind));const {data,error}=await(await employeeClient()).from('vault_entry').select(VAULT_COLUMNS).eq('kind',kind).order('name');if(error)throw new Error('목록을 불러오지 못했습니다.');return data as VaultEntry[];}
/** assetEmployees: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function assetEmployees(){await requireCapability('ASSET_MANAGE');const {data,error}=await(await employeeClient()).from('employee').select('id,name,employment_status').order('name');if(error)throw new Error('직원 정보를 불러오지 못했습니다.');return data as {id:string;name:string;employment_status:string}[];}

// Explicit own filters apply even to managers visiting the personal screen. RLS is the second boundary.
/** myAssetRecords: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function myAssetRecords(id?:string){
 await requireCapability('EMPLOYEE_ACCESS','/assets/me');
 if(id&&!isUuid(id))notFound();
 const db=await employeeClient(),identity=await db.rpc('current_employee_id');
 if(identity.error)throw new Error('장비 정보를 불러오지 못했습니다.');
 const me=identity.data as string|null;
 if(!me){if(id)notFound();return {me,assets:[] as Asset[],assignments:[] as AssetAssignment[],transfers:[] as AssetTransfer[]};}
 let assigned=db.from('asset_assignment').select(ASSIGNMENT_COLUMNS).eq('employee_id',me).order('assigned_at',{ascending:false});
 let outgoing=db.from('asset_transfer').select(TRANSFER_COLUMNS).eq('sender_id',me).order('requested_at',{ascending:false});
 let incoming=db.from('asset_transfer').select(TRANSFER_COLUMNS).eq('recipient_id',me).order('requested_at',{ascending:false});
 let current=db.from('asset').select(ASSET_COLUMNS).eq('current_holder_id',me).order('serial_number');
 if(id){assigned=assigned.eq('asset_id',id);outgoing=outgoing.eq('asset_id',id);incoming=incoming.eq('asset_id',id);current=current.eq('id',id);}
 const [a,o,i,c]=await Promise.all([assigned,outgoing,incoming,current]);
 if(a.error||o.error||i.error||c.error)throw new Error('장비 이력을 불러오지 못했습니다.');
 const assignments=a.data as AssetAssignment[],transfers=[...o.data,...i.data] as AssetTransfer[];
 if(id&&!assignments.length&&!transfers.length)notFound();
 return {me,assets:c.data as Asset[],assignments,transfers};
}
/** transferRecipients: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function transferRecipients(){
 await requireCapability('EMPLOYEE_ACCESS','/assets/me');
 const {data,error}=await(await employeeClient()).from('employee').select('id,name,employment_status').eq('employment_status','ACTIVE').order('name');
 if(error)throw new Error('직원 정보를 불러오지 못했습니다.');
 return data as {id:string;name:string;employment_status:string}[];
}

// Employee detail is not an authority boundary: repeat own/manager checks here.
/** employeeAssets: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function employeeAssets(employeeId:string){
 await requireCapability('EMPLOYEE_ACCESS');if(!isUuid(employeeId))notFound();
 const db=await employeeClient(),identity=await db.rpc('current_employee_id');if(identity.error)throw new Error('장비 정보를 불러오지 못했습니다.');
 const own=identity.data===employeeId;
 if(!own){await requireCapability('ASSET_MANAGE');}
 const {data,error}=await db.from('asset').select(ASSET_COLUMNS).eq('current_holder_id',employeeId).order('serial_number').limit(100);
 if(error)throw new Error('장비 정보를 불러오지 못했습니다.');
 return {assets:data as Asset[],own};
}
