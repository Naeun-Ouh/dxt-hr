/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:crypto, @/lib/auth/access, @/lib/permissions, @/lib/leave-simulation/data, @/lib/leave-simulation/input, @/lib/leave-simulation/engine.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: dynamic, runtime, POST의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {createHash} from 'node:crypto';
import {currentPrincipal} from '@/lib/auth/access';
import {can} from '@/lib/permissions';
import {simulationData} from '@/lib/leave-simulation/data';
import {parseCriteria} from '@/lib/leave-simulation/input';
import {simulate} from '@/lib/leave-simulation/engine';
import {exportSimulation} from '@/lib/leave-simulation/export';
export const dynamic='force-dynamic';export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
/** POST: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function POST(request:Request){
 const principal=await currentPrincipal();if(!principal||!can(principal,'LEAVE_MANAGE'))return Response.json({error:'접근할 수 없습니다.'},{status:404,headers});
 if(request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'요청을 확인해 주세요.'},{status:403,headers});
 try{
  const reader=request.body?.getReader();if(!reader)throw new Error();let length=0;const chunks:Uint8Array[]=[];for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>1024*1024){await reader.cancel();throw new Error();}chunks.push(value);}
  const criteria=parseCriteria(JSON.parse(Buffer.concat(chunks).toString('utf8')));const data=await simulationData();const report=simulate(data.people,data.ledger,criteria,data.evidenceThrough);
  const digest=createHash('sha256').update(JSON.stringify({criteria,data})).digest('hex');
  const url=new URL(request.url);
  if(url.searchParams.get('format')==='xlsx'){
   if(request.headers.get('x-preview-sha256')!==digest)return Response.json({error:'기준 또는 직원·원장이 변경되었습니다. 다시 실행해 주세요.'},{status:409,headers});
   return new Response(new Uint8Array(await exportSimulation(report,digest)),{headers:{...headers,'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="leave-simulation.xlsx"'}});
  }
  return Response.json({report,digest},{headers});
 }catch{return Response.json({error:'검증 기준과 직원 근거 형식을 확인해 주세요.'},{status:400,headers});}
}
