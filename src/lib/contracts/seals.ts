/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 company-seals.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: companySeals, sealBytes, previewSeal의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {notFound} from 'next/navigation';
import {createHash} from 'node:crypto';
import {requireCapability} from '../auth/access';
import {readRows} from '../operations/data';
import {operationsService} from '../operations/service';
import {isUuid} from '../employees/validation';
import {SEAL_COLUMNS,type CompanySeal} from './types';
/** companySeals: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function companySeals(){await requireCapability('EMPLOYMENT_CONTRACT_MANAGE');return readRows<CompanySeal>('company_seal',SEAL_COLUMNS,{ready:true},'uploaded_at');}
// Internal adapter. Call only after contract/private or seal-manager authorization.
/** sealBytes: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function sealBytes(seal:Pick<CompanySeal,'storage_path'|'sha256'>){
 const {data,error}=await operationsService().storage.from('company-seals').download(seal.storage_path);
 if(error||!data)throw new Error('Seal unavailable');
 const bytes=Buffer.from(await data.arrayBuffer());
 if(createHash('sha256').update(bytes).digest('hex')!==seal.sha256)throw new Error('Seal integrity check failed');
 return bytes;
}
/** previewSeal: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function previewSeal(id:string){
 await requireCapability('EMPLOYMENT_CONTRACT_MANAGE');if(!isUuid(id))notFound();
 const seal=(await readRows<CompanySeal>('company_seal',SEAL_COLUMNS,{id,ready:true}))[0];if(!seal)notFound();return sealBytes(seal);
}
