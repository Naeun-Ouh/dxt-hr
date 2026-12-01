/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/lib/auth/access, @/lib/permissions, @/lib/operations/data, @/lib/migration/review.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: dynamic, runtime, POST의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { currentPrincipal } from '@/lib/auth/access';
import { can } from '@/lib/permissions';
import { readRows } from '@/lib/operations/data';
import { boundedBody, previewMigration } from '@/lib/migration/review';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
/** POST: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function POST(request:Request){
 const principal=await currentPrincipal();
 if(!principal||!can(principal,'PRIVATE_HR_ACCESS'))return Response.json({error:'접근할 수 없습니다.'},{status:404,headers});
 if(request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'요청을 확인해 주세요.'},{status:403,headers});
 try{
  const bytes=await boundedBody(request);
  const form=await new Response(bytes.buffer as ArrayBuffer,{headers:{'Content-Type':request.headers.get('content-type')??''}}).formData();
  const source=form.get('source'),mapping=form.get('mapping');
  if(!(source instanceof File)||typeof mapping!=='string'||form.getAll('source').length!==1||form.getAll('mapping').length!==1)throw new Error('INVALID_INPUT');
  const employees=await readRows<{id:string}>('employee','id');
  const report=await previewMigration(Buffer.from(await source.arrayBuffer()),source.name,mapping,new Set(employees.map(e=>e.id)));
  return Response.json(report,{headers});
 }catch{return Response.json({error:'원본 형식, 크기, 매핑 및 직원 연결을 확인해 주세요.'},{status:400,headers});}
}
