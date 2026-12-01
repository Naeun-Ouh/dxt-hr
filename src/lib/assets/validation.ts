/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 장비 보유·인계와 비밀 계정 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./types, ../employees/validation.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: textField, assetInput, vaultInput, transferInput의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 장비 보유·인계와 비밀 계정 정보: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { ASSET_STATUSES,ASSET_TYPES,type VaultKind } from './types';
import { isUuid } from '../employees/validation';
/** textField: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function textField(form:FormData,key:string,max:number,required=false) {
 const raw=form.get(key);if(raw!==null&&typeof raw!=='string')throw new Error('입력 형식을 확인해 주세요.');
 const value=String(raw??'').trim();if(value.length>max||(required&&!value))throw new Error('필수 항목과 입력 길이를 확인해 주세요.');return value;
}
/** uuidField: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function uuidField(form:FormData,key:string){const value=textField(form,key,36);if(value&&!isUuid(value))throw new Error('선택 항목을 확인해 주세요.');return value||null;}
/** assetInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function assetInput(form:FormData){
 const type=textField(form,'type',30),status=textField(form,'status',30),current_holder_id=uuidField(form,'current_holder_id');
 if(!Object.hasOwn(ASSET_TYPES,type)||!Object.hasOwn(ASSET_STATUSES,status))throw new Error('유형과 상태를 확인해 주세요.');
 if(status==='IN_USE'&&!current_holder_id)throw new Error('사용중인 장비는 보유자를 선택해 주세요.');
 if(['AVAILABLE','DISPOSED'].includes(status)&&current_holder_id)throw new Error('보유·폐기 상태로 변경하려면 보유자를 반납으로 변경해 주세요.');
 return {type,status,current_holder_id,manufacturer:textField(form,'manufacturer',100),model:textField(form,'model',200),serial_number:textField(form,'serial_number',100,true)};
}
/** vaultInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function vaultInput(form:FormData,kind:VaultKind,isNew:boolean){
 const name=textField(form,'name',200,true),login_id=kind==='account'?textField(form,'login_id',200,true):'',url=kind==='account'?textField(form,'url',2000):'',memo=textField(form,'memo',2000);
 if(url){let parsed:URL;try{parsed=new URL(url);}catch{throw new Error('http 또는 https URL을 입력해 주세요.');}if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password)throw new Error('로그인 정보가 포함되지 않은 http 또는 https URL을 입력해 주세요.');}
 const raw=form.get('secret');if(raw!==null&&typeof raw!=='string')throw new Error('비밀값 입력을 확인해 주세요.');
 // Password whitespace is significant. Never trim or echo it in validation errors.
 let secret=String(raw??'');if(kind==='windows')secret=secret.trim().toUpperCase();
 if((isNew&&!secret)||secret.length>4096||(kind==='windows'&&secret&&!/^[A-Z0-9]{5}(-[A-Z0-9]{5}){4}$/.test(secret)))throw new Error(kind==='windows'?'제품키는 5자리씩 하이픈으로 구분한 25자입니다.':'비밀번호를 1~4096자로 입력해 주세요.');
 return {secret,values:{name,login_id,url,memo,device_asset_id:kind==='windows'?uuidField(form,'device_asset_id'):null,assigned_employee_id:kind==='windows'?uuidField(form,'assigned_employee_id'):null,key_suffix:kind==='windows'&&secret?secret.slice(-5):''}};
}

/** transferInput: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function transferInput(form:FormData){
 const recipient=uuidField(form,'recipient_id'),date=textField(form,'handoff_date',10,true),memo=textField(form,'memo',2000);
 if(!recipient||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new Error('수신자와 인계일을 확인해 주세요.');
 return {recipient,date,memo};
}
