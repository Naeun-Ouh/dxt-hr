/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 reserve_company_seal, company-seals, activate_company_seal, deactivate_company_seal.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: SealResult, uploadCompanySeal, deactivateCompanySeal의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {randomUUID} from 'node:crypto';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {operationsService} from '../operations/service';
import {isUuid} from '../employees/validation';
import {normalizeSeal,SEAL_MAX_BYTES} from './seal-image';
export interface SealResult {error?:string;success?:string}
/** uploadCompanySeal: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function uploadCompanySeal(_state:SealResult,form:FormData):Promise<SealResult>{
 await requireCapability('EMPLOYMENT_CONTRACT_MANAGE');
 try{
  const company=String(form.get('company')||'').trim(),representative=String(form.get('representative')||'').trim(),expected=String(form.get('expected')||'');
  const file=form.get('seal');
  if(!company||!representative||company.length>100||representative.length>100||/[\x00-\x1f\x7f]/.test(company+representative)||expected&&!isUuid(expected)||!(file instanceof File)||file.size>SEAL_MAX_BYTES)throw new Error('Invalid upload');
  const {bytes,hash}=await normalizeSeal(Buffer.from(await file.arrayBuffer())),id=randomUUID(),db=await employeeClient();
  const {error:reserve}=await db.rpc('reserve_company_seal',{p_id:id,p_company:company,p_representative:representative,p_hash:hash});if(reserve)throw reserve;
  const {error:upload}=await operationsService().storage.from('company-seals').upload(`${id}/seal.png`,bytes,{contentType:'image/png',upsert:false});if(upload)throw upload;
  const {error:activate}=await db.rpc('activate_company_seal',{p_id:id,p_expected:expected||null});if(activate)throw activate;
  revalidatePath('/admin/contracts','layout');return {success:'새 직인이 활성화되었습니다. 이후 회사 서명부터 적용됩니다.'};
 }catch{return {error:'직인을 저장하지 못했습니다. 1MB 이하 PNG와 입력 정보를 확인하고, 다른 관리자가 변경했다면 새로고침해 주세요.'};}
}
/** deactivateCompanySeal: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function deactivateCompanySeal(_state:SealResult,form:FormData):Promise<SealResult>{
 await requireCapability('EMPLOYMENT_CONTRACT_MANAGE');
 const id=String(form.get('expected')||'');if(!isUuid(id))return {error:'새로고침 후 다시 시도해 주세요.'};
 const {error}=await (await employeeClient()).rpc('deactivate_company_seal',{p_expected:id});
 if(error)return {error:'직인 상태가 변경되었습니다. 새로고침해 주세요.'};
 revalidatePath('/admin/contracts','layout');return {success:'직인 사용을 중지했습니다. 기존 계약은 유지됩니다.'};
}
