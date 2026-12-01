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
