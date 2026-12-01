/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 payroll_record, record_payroll.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: savePayroll의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
/** 사용자 입력을 검증·암호화한 후 DB 권한/중복 검사에 맡긴다. 지급 실행이나 직원 권한 부여 기능이 아니다. */
import {revalidatePath} from 'next/cache';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {decryptHr,encryptHr} from '../employees/crypto-server';
import {validatePayroll} from './validation';
/** savePayroll: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function savePayroll(form:FormData):Promise<{error?:string;ok?:boolean}>{
 await requireCapability('PAYROLL_READ');await requireCapability('PAYROLL_MANAGE');
 let p;try{p=validatePayroll(Object.fromEntries([...form.entries()].map(([k,v])=>[k,typeof v==='string'?v:''])));}catch(e){return {error:e instanceof Error?e.message:'입력 확인이 필요합니다.'};}
 const db=await employeeClient();
 if(p.values.paidDate&&p.values.paidDate>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))return {error:'미래 지급일은 실제 지급으로 기록할 수 없습니다.'};
 if(p.included){
  const {data:parent,error:parentError}=await db.from('payroll_record').select('id,employee_id,period,kind,status,encrypted_payload').eq('id',p.included).maybeSingle();
  if(parentError||!parent||parent.employee_id!==p.employee||parent.period!==p.period||parent.kind!=='PAYROLL'||parent.status==='VOID')return {error:'같은 직원·귀속월의 유효한 월 급여를 선택하세요.'};
  if(p.status==='VERIFIED'&&parent.status!=='VERIFIED')return {error:'포함된 월 급여를 먼저 확정하세요.'};
  try{const gross=(JSON.parse(decryptHr(parent.encrypted_payload,`${parent.id}:payroll`)) as {gross:number|null}).gross;
   if(p.values.gross!==null&&gross!==null&&p.values.gross>gross)return {error:'포함 상여가 월 급여 총액보다 큽니다. 원본을 확인하세요.'};
  }catch{return {error:'원본 급여 근거를 확인할 수 없습니다.'};}
 }

 // 같은 요청의 재전송은 먼저 기존 값을 확인한다. 매번 다른 암호화 난수로 중복 이력을 만들지 않는다.
 const {data:existing,error:readError}=await db.from('payroll_record').select('id').eq('id',p.id).maybeSingle();
 if(readError)return {error:'권한 또는 연결을 확인하세요.'};
 if(existing)return {error:'이미 처리된 요청입니다. 목록을 새로고침해 확인하세요.'};
 const {error}=await db.rpc('record_payroll',{p_id:p.id,p_employee:p.employee,p_period:p.period,p_kind:p.kind,p_reference:p.source,p_status:p.status,p_included:p.included,p_previous:p.previous,p_ciphertext:encryptHr(JSON.stringify(p.values),`${p.id}:payroll`)});
 if(error)return {error:'저장하지 못했습니다. 중복 원본·월 급여·동시 정정 또는 권한을 확인하세요.'};
 revalidatePath('/admin/payroll');return {ok:true};
}
