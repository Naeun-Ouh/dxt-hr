/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원이 작성하는 개인 경력과 프로필.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 has_app_capability.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: POST의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {currentEmployeeId,currentPrincipal} from '@/lib/auth/access';
import {can} from '@/lib/permissions';
import {employeeClient} from '@/lib/employees/data';
import {isUuid} from '@/lib/employees/validation';
import {careerWorkspace} from '@/lib/career/data';
import {careerWorkbook} from '@/lib/career/export';
/** POST: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function POST(request:Request){
 const headers={'Cache-Control':'private, no-store'};
 const principal=await currentPrincipal();if(!principal||!can(principal,'EMPLOYEE_ACCESS'))return new Response('Forbidden',{status:403,headers});
 try{
 if(request.headers.get('origin')!==new URL(request.url).origin)return new Response('Forbidden',{status:403,headers});
 let bytes='';const reader=request.body?.getReader();if(!reader)return new Response('Invalid selection',{status:400,headers});let length=0;const decoder=new TextDecoder();for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>20000){await reader.cancel();return new Response('Too large',{status:413,headers});}bytes+=decoder.decode(value,{stream:true});}bytes+=decoder.decode();
 let employeeIds:string[],careerIds:string[];
 try{const form=new URLSearchParams(bytes);employeeIds=JSON.parse(form.get('employee_ids')||'');careerIds=JSON.parse(form.get('career_ids')||'');if(!Array.isArray(employeeIds)||!employeeIds.length||employeeIds.length>50||!Array.isArray(careerIds)||careerIds.length>500||[...employeeIds,...careerIds].some(v=>typeof v!=='string'||!isUuid(v))||new Set(employeeIds).size!==employeeIds.length||new Set(careerIds).size!==careerIds.length)throw new Error();}catch{return new Response('Invalid selection',{status:400,headers});}
 const self=await currentEmployeeId();if(employeeIds.some(id=>id!==self)){if(!can(principal,'CAREER_PROFILE_READ')||!can(principal,'CAREER_PROFILE_EXPORT'))return new Response('Forbidden',{status:403,headers});}
 const db=await employeeClient();if(employeeIds.some(id=>id!==self)){const result=await db.rpc('has_app_capability',{requested:'CAREER_PROFILE_EXPORT'});if(result.error||result.data!==true)return new Response('Forbidden',{status:403,headers});}
 const workspaces=await Promise.all(employeeIds.map(id=>careerWorkspace(id)));const all=workspaces.flatMap(w=>w?.careers||[]);if(careerIds.some(id=>!all.some(c=>c.id===id)))return new Response('Forbidden selection',{status:403,headers});
 const file=await careerWorkbook(workspaces.flatMap(w=>w?[w.person]:[]),workspaces.flatMap(w=>w?.profile?[w.profile]:[]),all.filter(c=>careerIds.includes(c.id)),workspaces[0]?.projects||[]);
 return new Response(new Uint8Array(file),{headers:{...headers,'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="DXT_Career.xlsx"'}});
 }catch{return new Response('Export unavailable',{status:403,headers});}
}
