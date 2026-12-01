/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./dry-run.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: SOURCE_LIMIT, MAPPING_LIMIT, BODY_LIMIT, ReviewReport, previewMigration, boundedBody의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { dryRun, readMapping, readRows, workbookRows } from './dry-run';
export const SOURCE_LIMIT=3*1024*1024;
export const MAPPING_LIMIT=512*1024;
export const BODY_LIMIT=4*1024*1024;
export type ReviewReport=ReturnType<typeof dryRun>;
/** No persistence: the caller must authorize before reading the request. */
/** previewMigration: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function previewMigration(source:Buffer,filename:string,mappingText:string,employeeIds:ReadonlySet<string>):Promise<ReviewReport>{
 if(source.length===0||source.length>SOURCE_LIMIT||Buffer.byteLength(mappingText)>MAPPING_LIMIT)throw new Error('INVALID_INPUT');
 const mapping=readMapping(JSON.parse(mappingText));
 if(Object.values(mapping.employees).some(id=>!employeeIds.has(id)))throw new Error('INVALID_INPUT');
 if(filename.toLowerCase().endsWith('.xlsx')){const parsed=await workbookRows(source,mapping);return dryRun(source,parsed.rows,mapping,parsed.diagnostics);}
 if(!filename.toLowerCase().endsWith('.json'))throw new Error('INVALID_INPUT');
 return dryRun(source,readRows(JSON.parse(source.toString('utf8'))),mapping);
}
/** boundedBody: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function boundedBody(request:Request):Promise<Uint8Array>{
 if(Number(request.headers.get('content-length'))>BODY_LIMIT)throw new Error('INVALID_INPUT');
 const reader=request.body?.getReader();if(!reader)throw new Error('INVALID_INPUT');
 const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>BODY_LIMIT){await reader.cancel();throw new Error('INVALID_INPUT');}chunks.push(next.value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
