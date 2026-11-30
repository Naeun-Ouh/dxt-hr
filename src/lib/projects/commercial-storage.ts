import 'server-only';
import {createHash} from 'node:crypto';
import {validateDocument} from '../hr-documents/validation';
import {operationsService} from '../operations/service';
const BUCKET='project-contract-documents',MAX=4*1024*1024;
export async function uploadProjectObject(path:string,bytes:Buffer,mime:string){if(bytes.length>MAX)throw new Error('파일은 4MB 이하로 선택해 주세요.');const {error}=await operationsService().storage.from(BUCKET).upload(path,bytes,{contentType:mime,upsert:false});if(error)throw new Error('파일을 저장할 수 없습니다. 다시 업로드해 주세요.');}
export async function readProjectObject(doc:{storage_path:string;sha256:string;byte_size:number}){
 if(doc.byte_size<1||doc.byte_size>MAX)throw new Error('Invalid file size');const {data,error}=await operationsService().storage.from(BUCKET).download(doc.storage_path);if(error||!data||data.size>MAX)throw new Error('File unavailable');const bytes=Buffer.from(await data.arrayBuffer());if(bytes.length!==doc.byte_size||createHash('sha256').update(bytes).digest('hex')!==doc.sha256)throw new Error('File integrity mismatch');return bytes;
}

export async function finishVerifiedProjectDocument(doc:{id:string;filename:string;mime_type:string;storage_path:string;sha256:string;byte_size:number}){
 // Re-read the private object: upload success/Storage metadata alone is not byte evidence.
 const bytes=await readProjectObject(doc);
 const {hash}=await validateDocument(new File([new Uint8Array(bytes)],doc.filename,{type:doc.mime_type}));
 const {error}=await operationsService().rpc('finish_project_document',{p_id:doc.id,p_sha256:hash,p_size:bytes.length,p_mime:doc.mime_type});
 if(error)throw new Error('문서 무결성 확인을 완료하지 못했습니다.');
}
