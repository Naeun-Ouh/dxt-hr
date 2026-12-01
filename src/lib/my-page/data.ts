/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 로그인한 직원의 업무 현황.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 leave_today, leave_sources, career, employment_contract, hr_certificate, expense_claim, expense_item, asset.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: myPageData의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 로그인한 직원의 업무 현황: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {currentEmployeeId,requireCapability} from '../auth/access';
import {employeeClient,getEmployee,organizations} from '../employees/data';
import type {Source} from '../leave/types';

// No employee identifier is accepted by this entry point, including for managers.
/** myPageData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function myPageData(){
 await requireCapability('EMPLOYEE_ACCESS','/me');
 const db=await employeeClient();
 const [id,date]=await Promise.all([currentEmployeeId(),db.rpc('leave_today')]);
 if(!id)return null;
 if(date.error||typeof date.data!=='string')throw new Error('내 정보를 불러오지 못했습니다.');
 const today=date.data,year=Number(today.slice(0,4));
 const count=async(query:PromiseLike<{count:number|null;error:unknown}>)=>{const r=await query;if(r.error||r.count===null)throw new Error('Summary unavailable');return r.count;};
 const [profile,departments,leave,projects,signatures,pendingCertificates,issuedCertificates,expense,assets]=await Promise.allSettled([
  getEmployee(id),organizations(),
  (async()=>{const r=await db.rpc('leave_sources',{p_employee:id,p_year:year});if(r.error)throw new Error('Leave unavailable');const sources=r.data as Source[];return {usable:sources.filter(s=>s.bucket!=='BIRTHDAY').reduce((n,s)=>n+Number(s.usable_balance),0),unverified:sources.some(s=>s.bucket!=='BIRTHDAY'&&!s.validity_confirmed&&Number(s.balance)>0)};})(),
  count(db.from('career').select('id',{count:'exact'}).eq('employee_id',id).limit(1)),
  count(db.from('employment_contract').select('id',{count:'exact'}).eq('employee_id',id).in('status',['SENT','VIEWED']).limit(1)),
  count(db.from('hr_certificate').select('id',{count:'exact'}).eq('employee_id',id).in('status',['REQUESTED','APPROVED']).limit(1)),
  count(db.from('hr_certificate').select('id',{count:'exact'}).eq('employee_id',id).eq('status','ISSUED').limit(1)),
  (async()=>{const r=await db.from('expense_claim').select('id,status').eq('employee_id',id).eq('usage_month',today.slice(0,7)+'-01').limit(1);if(r.error)throw new Error('Expense unavailable');if(!r.data?.length)return {status:null,amount:0};const items=await db.from('expense_item').select('amount').eq('claim_id',r.data[0].id).limit(501);if(items.error||!items.data||items.data.length>500)throw new Error('Expense unavailable');return {status:r.data[0].status as string,amount:items.data.reduce((n,i)=>n+Number(i.amount),0)};})(),
  count(db.from('asset').select('id',{count:'exact'}).eq('current_holder_id',id).limit(1)),
 ]);
 if(profile.status==='rejected')throw new Error('내 정보를 불러오지 못했습니다.');
 return {profile:profile.value,department:departments.status==='fulfilled'?departments.value.find(d=>d.id===profile.value.department_id)?.name||'미배정':'확인할 수 없음',today,leave,projects,signatures,pendingCertificates,issuedCertificates,expense,assets};
}
