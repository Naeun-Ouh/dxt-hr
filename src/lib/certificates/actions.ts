/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 재직·퇴직증명서 요청과 고정 PDF.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 request_retirement_certificate, request_hr_certificate, cancel_hr_certificate, review_hr_certificate, save_hr_certificate_setting.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: certificateAction의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {isUuid} from '../employees/validation';
import {issueCertificate} from './storage';
import {CertificatePdfSizeError} from './limits';
/** certificateAction: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function certificateAction(form:FormData):Promise<{error?:string;ok?:boolean}>{
 const action=String(form.get('action')||'');await requireCapability(['retirement','approve','reject','retry','settings'].includes(action)?'HR_CERTIFICATE_MANAGE':'EMPLOYEE_ACCESS');
 const id=String(form.get('id')||'');if(action!=='settings'&&!isUuid(id))return {error:'요청을 확인해 주세요.'};
 if(form.has('employee_id')&&action!=='retirement')return {error:'직원 지정은 허용하지 않습니다.'};
 const db=await employeeClient();let result;
 if(action==='retirement'){const employee=String(form.get('employee_id')||'');if(!isUuid(employee))return {error:'퇴사 직원을 선택하세요.'};result=await db.rpc('request_retirement_certificate',{p_id:id,p_employee:employee,p_purpose:String(form.get('purpose')||''),p_note:String(form.get('note')||'')});}
 else if(action==='request')result=await db.rpc('request_hr_certificate',{p_id:id,p_purpose:String(form.get('purpose')||''),p_note:String(form.get('note')||'')});
 else if(action==='cancel')result=await db.rpc('cancel_hr_certificate',{p_id:id});
 else if(action==='approve'||action==='reject')result=await db.rpc('review_hr_certificate',{p_id:id,p_action:action==='approve'?'APPROVED':'REJECTED',p_reason:String(form.get('reason')||'')});
 else if(action==='settings')result=await db.rpc('save_hr_certificate_setting',{p_address:String(form.get('address')||''),p_registration:String(form.get('registration')||'')});
 else if(action!=='retry')return {error:'지원하지 않는 작업입니다.'};
 if(result?.error)return {error:'요청 상태·권한·필수 입력을 확인해 주세요. 승인에는 활성 회사 직인이 필요합니다.'};
 if(action==='approve'||action==='retry'){try{await issueCertificate(id);}catch(error){if(error instanceof CertificatePdfSizeError)return {error:error.message};return {error:'승인은 보존되었습니다. 직인/저장소 설정을 확인한 뒤 발급 재시도를 눌러 주세요.'};}}
 revalidatePath('/certificates/me');revalidatePath('/admin/certificates');return {ok:true};
}
