/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 finish_project_document.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: uploadProjectObject, readProjectObject, finishVerifiedProjectDocument의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {createHash} from 'node:crypto';
import {validateDocument} from '../hr-documents/validation';
import {operationsService} from '../operations/service';
const BUCKET='project-contract-documents',MAX=4*1024*1024;
/** uploadProjectObject: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function uploadProjectObject(path:string,bytes:Buffer,mime:string){if(bytes.length>MAX)throw new Error('파일은 4MB 이하로 선택해 주세요.');const {error}=await operationsService().storage.from(BUCKET).upload(path,bytes,{contentType:mime,upsert:false});if(error)throw new Error('파일을 저장할 수 없습니다. 다시 업로드해 주세요.');}
/** readProjectObject: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function readProjectObject(doc:{storage_path:string;sha256:string;byte_size:number}){
 if(doc.byte_size<1||doc.byte_size>MAX)throw new Error('Invalid file size');const {data,error}=await operationsService().storage.from(BUCKET).download(doc.storage_path);if(error||!data||data.size>MAX)throw new Error('File unavailable');const bytes=Buffer.from(await data.arrayBuffer());if(bytes.length!==doc.byte_size||createHash('sha256').update(bytes).digest('hex')!==doc.sha256)throw new Error('File integrity mismatch');return bytes;
}

/** finishVerifiedProjectDocument: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function finishVerifiedProjectDocument(doc:{id:string;filename:string;mime_type:string;storage_path:string;sha256:string;byte_size:number}){
 // Re-read the private object: upload success/Storage metadata alone is not byte evidence.
 const bytes=await readProjectObject(doc);
 const {hash}=await validateDocument(new File([new Uint8Array(bytes)],doc.filename,{type:doc.mime_type}));
 const {error}=await operationsService().rpc('finish_project_document',{p_id:doc.id,p_sha256:hash,p_size:bytes.length,p_mime:doc.mime_type});
 if(error)throw new Error('문서 무결성 확인을 완료하지 못했습니다.');
}
