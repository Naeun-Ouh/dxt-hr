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
