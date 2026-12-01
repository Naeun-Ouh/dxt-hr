/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 재직·퇴직증명서 요청과 고정 PDF.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 company_seal, hr-certificates, finish_hr_certificate, record_hr_certificate_download.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: issueCertificate, downloadCertificate의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {createHash,randomUUID} from 'node:crypto';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {operationsService} from '../operations/service';
import {sealBytes} from '../contracts/seals';
import {certificate} from './data';
import {certificatePdf} from './pdf';
import {assertCertificatePdfSize} from './limits';
/** issueCertificate: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function issueCertificate(id:string){
 await requireCapability('HR_CERTIFICATE_MANAGE');const c=await certificate(id);if(c.status==='ISSUED')return;
 if(c.status!=='APPROVED'||!c.seal_id)throw new Error('승인 상태를 확인해 주세요.');
 const service=operationsService();const {data:seal,error}=await service.from('company_seal').select('storage_path,sha256').eq('id',c.seal_id).single();if(error||!seal)throw new Error('직인을 확인해 주세요.');
 const bytes=await certificatePdf(c,await sealBytes(seal));assertCertificatePdfSize(bytes.byteLength);const hash=createHash('sha256').update(bytes).digest('hex'),objectPath=`${id}/${randomUUID()}.pdf`;
 const {error:upload}=await service.storage.from('hr-certificates').upload(objectPath,bytes,{contentType:'application/pdf',upsert:false});if(upload)throw new Error('PDF 저장 실패. 발급 재시도를 이용해 주세요.');
 const {error:finish}=await service.rpc('finish_hr_certificate',{p_id:id,p_path:objectPath,p_hash:hash});if(finish)throw new Error('PDF 발급 재시도를 이용해 주세요.');
}
/** downloadCertificate: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function downloadCertificate(id:string){
 const c=await certificate(id);if(c.status!=='ISSUED'||!c.pdf_path||!c.pdf_sha256)return null;
 const {data,error}=await operationsService().storage.from('hr-certificates').download(c.pdf_path);if(error||!data)return null;
 assertCertificatePdfSize(data.size);const bytes=Buffer.from(await data.arrayBuffer());assertCertificatePdfSize(bytes.byteLength);if(createHash('sha256').update(bytes).digest('hex')!==c.pdf_sha256)return null;
 const db=await employeeClient();const {error:audit}=await db.rpc('record_hr_certificate_download',{p_id:id});if(audit)return null;return bytes;
}
