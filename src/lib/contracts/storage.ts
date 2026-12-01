/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 company_seal, employment-contracts, complete_employment_contract.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: finalizeContract, downloadContract의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import { createHash,randomUUID } from 'node:crypto';
import { operationsService } from '../operations/service';
import { contractDetail } from './data';
import { contractPdf } from './pdf';
import {sealBytes} from './seals';
import {SEAL_COLUMNS,type CompanySeal} from './types';
// Provider API is isolated here; domain records store only path and digest.
/** finalizeContract: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function finalizeContract(id:string){
 const {c,body,version,signatures}=await contractDetail(id,true);
 if(c.status==='COMPLETED')return;
 if(!c.company_signed_at||!version||!body||signatures.length!==2)throw new Error('Contract not signed');
 const service=operationsService(),company=signatures.find(s=>s.party==='COMPANY');
 let seal:Buffer|undefined;
 if(company?.company_seal_id){const {data,error}=await service.from('company_seal').select(SEAL_COLUMNS).eq('id',company.company_seal_id).single();if(error||!data)throw new Error('Seal unavailable');seal=await sealBytes(data as CompanySeal);}
 const bytes=await contractPdf(c,body,version.body_sha256,signatures,seal),hash=createHash('sha256').update(bytes).digest('hex');
 const objectPath=`${id}/${randomUUID()}.pdf`;
 const {error}=await service.storage.from('employment-contracts').upload(objectPath,bytes,{contentType:'application/pdf',upsert:false});if(error)throw new Error('Contract storage unavailable');
 const {error:finish}=await service.rpc('complete_employment_contract',{p_id:id,p_version:c.current_version,p_path:objectPath,p_hash:hash});if(finish)throw new Error('Contract finalization unavailable');
}
/** downloadContract: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function downloadContract(id:string){
 const {c}=await contractDetail(id,true);if(c.status!=='COMPLETED'||!c.pdf_path||!c.pdf_sha256)return null;
 const {data,error}=await operationsService().storage.from('employment-contracts').download(c.pdf_path);if(error||!data)return null;
 const bytes=Buffer.from(await data.arrayBuffer());if(createHash('sha256').update(bytes).digest('hex')!==c.pdf_sha256)return null;
 return bytes;
}
