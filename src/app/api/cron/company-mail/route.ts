/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
// Issue #15: retained tombstone for stale schedules; never loads credentials or runs a worker.
export const dynamic='force-dynamic';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function GET(){
 return Response.json({disabled:true,reason:'Automatic company mail is deferred'},{status:410,headers:{'Cache-Control':'no-store'}});
}
