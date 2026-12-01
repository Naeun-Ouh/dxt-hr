/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 비공개 인사서류.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 employee-hr-documents.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: uploadHrObject, readHrObject의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 비공개 인사서류: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {createHash} from 'node:crypto';
import {MAX_DOCUMENT_BYTES} from './types';
import {operationsService} from '../operations/service';
// Private object adapter. No public or signed URL, no upsert, no client path.
/** uploadHrObject: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function uploadHrObject(path:string,bytes:Buffer,mime:string){
 const {error}=await operationsService().storage.from('employee-hr-documents').upload(path,bytes,{contentType:mime,upsert:false});
 if(error)throw new Error('파일 저장에 실패했습니다.');
}
/** readHrObject: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function readHrObject(doc:{storage_path:string;sha256:string;byte_size:number}){
 if(doc.byte_size>MAX_DOCUMENT_BYTES)throw new Error('서류 용량 한도를 초과했습니다. 인사 담당자에게 문의해 주세요.');
 const {data,error}=await operationsService().storage.from('employee-hr-documents').download(doc.storage_path);
 if(error||!data)throw new Error('파일을 찾을 수 없습니다.');
 const bytes=Buffer.from(await data.arrayBuffer());
 if(bytes.length!==doc.byte_size||createHash('sha256').update(bytes).digest('hex')!==doc.sha256)throw new Error('파일 무결성 확인에 실패했습니다.');
 return bytes;
}
