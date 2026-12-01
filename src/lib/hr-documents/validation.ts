/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 비공개 인사서류.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:crypto, sharp, pdf-lib, ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: validateDocument의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 비공개 인사서류: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {PDFDocument} from 'pdf-lib';
import {MAX_DOCUMENT_BYTES,DOCUMENT_SIZE_MESSAGE} from './types';
export {MAX_DOCUMENT_BYTES} from './types';
/** validateDocument: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function validateDocument(file:File){
 if(file.size>MAX_DOCUMENT_BYTES)throw new Error(DOCUMENT_SIZE_MESSAGE);
 if(!file.size||!file.name||file.name.length>200||/[\x00-\x1f\x7f/\\]/.test(file.name))throw new Error('파일명과 파일 내용을 확인해 주세요.');
 const bytes=Buffer.from(await file.arrayBuffer());
 const extension=file.name.split('.').pop()?.toLowerCase();
 if(file.type==='application/pdf'&&extension==='pdf'&&bytes.subarray(0,5).toString()==='%PDF-'){
  try{const pdf=await PDFDocument.load(bytes);if(pdf.getPageCount()<1)throw new Error();}catch{throw new Error('정상적인 PDF 파일을 선택해 주세요.');}
 }else if((file.type==='image/png'&&extension==='png'&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))||(file.type==='image/jpeg'&&['jpg','jpeg'].includes(extension||'')&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)){
  try{await sharp(bytes,{limitInputPixels:40000000,failOn:'warning'}).raw().toBuffer();}catch{throw new Error('정상적인 PNG / JPG 파일을 선택해 주세요.');}
 }else throw new Error('PDF / PNG / JPG 형식과 파일 내용이 일치해야 합니다.');
 return {bytes,hash:createHash('sha256').update(bytes).digest('hex')};
}
