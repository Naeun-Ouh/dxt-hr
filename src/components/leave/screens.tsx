/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./promotion-guide, @/lib/leave/experience, @/lib/leave/holidays, @/components/ui/primitives, next/link, next/image.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: LeaveScreen의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {PromotionGuide} from './promotion-guide';
import {balanceExperience,annualGrantEvidence} from '@/lib/leave/experience';
import {holidayData} from '@/lib/leave/holidays';
import { PageHeader,SummaryStrip,SummaryCard } from '@/components/ui/primitives';
import Link from 'next/link';
import Image from 'next/image';
import {notFound} from 'next/navigation';
import {requireCapability} from '@/lib/auth/access';
import {can,type Principal} from '@/lib/permissions';
import type {SearchParams} from '@/lib/employees/data';
import {readRows} from '@/lib/operations/data';
import {ownEmployee,today,summary,requests,requestDetail,ledger,history,calendar,leaveRpc,grantEvidence} from '@/lib/leave/data';
import {UNITS,BUCKETS,EVENT_LABELS,type Source,type LeaveRequest,type Summary} from '@/lib/leave/types';
import {RequestForm,DecisionForm,ApprovalTable,SourceManager,LeaveDrawer,LeaveBadge} from './forms';
type Person={id:string;name:string;department_id:string|null;employment_status:string};
/** people: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
const people=()=>readRows<Person>('employee','id,name,department_id,employment_status');
/** Heading: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function Heading({title,description,request=false}:{title:string;description:string;request?:boolean}){return <PageHeader title={title} description={description} actions={request&&<Link className="button primary" href="/leave/request">휴가 신청</Link>}/>;}
/** Saved: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function Saved({query}:{query:SearchParams}){return query.saved==='1'?<p role="status" className="success-banner">저장했습니다.</p>:null;}
/** yearFor: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function yearFor(query:SearchParams,date:string){const value=String(query.year||date.slice(0,4));return /^[1-9]\d{3}$/.test(value)&&Number(value)>=1900?Number(value):Number(date.slice(0,4));}
/** Year: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function Year({year}:{year:number}){return <form className="birthday-year"><label htmlFor="leave-year">연도</label><input id="leave-year" type="number" name="year" min="1900" max="9999" defaultValue={year}/><button className="button">조회</button></form>;}
/** SummaryCards: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
async function SummaryCards({data,sources,rows}:{data:Summary;sources:Source[];rows:LeaveRequest[]}){const view=balanceExperience(sources,rows,data.as_of);const evidence=await grantEvidence(data.employee_id,data.year),grant=annualGrantEvidence(evidence.rows,evidence.sources,data.year);return <div className="leave-summary"><SummaryStrip label="휴가 잔여 현황"><SummaryCard label="당해연차 부여·양수 정정 (확인 원장)" value={grant.hasEvidence?grant.positive+'일':'부여 원본 확인 필요'}/><SummaryCard label="당해연차 음수 정정" value={grant.hasEvidence?grant.negative+'일':'원본 확인 필요'}/><SummaryCard label="당해연차 사용 (취소 반환 반영)" value={grant.used+'일'}/><SummaryCard label="원장 잔액 (기간 미확정·만료 포함)" value={data.historical_balance+'일'}/><SummaryCard label={data.year+'년 · '+data.as_of+' 현재 사용 가능'} value={data.balance+'일'}/>{Object.entries(BUCKETS).map(([bucket,label])=><SummaryCard key={bucket} label={label} value={view.buckets[bucket as keyof typeof BUCKETS].known?view.buckets[bucket as keyof typeof BUCKETS].available+'일':'부여 확인 필요'}/>)}<SummaryCard label="사용 (취소 반환 반영)" value={data.used+'일'}/><SummaryCard label="승인 대기 · 생일 별도" value={view.pending+'일'}/><SummaryCard label="대기 고려 예상" value={view.estimated+'일'}/><SummaryCard label="60일 내 사용기간 종료" value={view.expiring+'일'}/><SummaryCard label="사용기간 미확정 잔액" value={view.unknown+'일'}/></SummaryStrip><p className="muted">부여·양수 정정은 확인 원장의 양수 기록 합계이며 법정 총발생량이 아닙니다. 음수 정정에는 이월 이동·정정이 포함될 수 있습니다.{grant.legacyUnverified&&' 기존 이관 재원은 원본 부여 내역 확인이 필요합니다.'} 대기 고려 예상은 현재 사용 가능 잔액에서 대기 일수를 뺀 참고값입니다. 재원 예약이나 승인 보장이 아니며 신청일·승인 순서에 따라 달라집니다. 생일 대기 {view.birthdayPending}일은 별도입니다.{view.shortfall>0&&` 대기 포함 부족 예상 ${view.shortfall}일.`} 부여 기록이 없는 유형은 0일로 확정하지 않습니다.</p></div>;}


/** SourceView: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
async function SourceView({id,year}:{id:string;year:number}){const sources=await leaveRpc<Source[]>('leave_sources',{p_employee:id,p_year:year});return <section className="surface table-scroll"><h2>휴가 부여 내역</h2><p className="muted">사용기간 종료 예정 재원은 사용계획을 확인해 주세요. 이 화면은 법정 사용촉진 완료나 권리 소멸, 임금 정산을 판단하지 않습니다.</p><table className="asset-table"><thead><tr><th>구분</th><th>부여 연도</th><th>원장 잔액</th><th>오늘 사용 가능</th><th>사용 기간</th><th>근거</th></tr></thead><tbody>{sources.map(s=><tr key={s.id}><td>{BUCKETS[s.bucket]}</td><td>{s.year}</td><td>{s.balance}일</td><td>{s.validity_confirmed?s.usable_balance+'일':'확인 필요'}</td><td>{s.validity_confirmed?`${s.valid_from} – ${s.valid_until}`:'사용기간 확인 필요'}</td><td>{s.note}</td></tr>)}</tbody></table>{!sources.length&&<p className="empty-state">확인된 부여 내역이 없습니다.</p>}</section>;}

/** RequestTable: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function RequestTable({rows,names}:{rows:LeaveRequest[];names?:Record<string,string>}){return <div className="surface table-scroll"><table className="asset-table"><thead><tr>{names&&<th>직원</th>}<th>휴가 유형</th><th>시작일</th><th>종료일</th><th>사용 일수</th><th>상태</th><th>신청일</th><th>상세</th></tr></thead><tbody>{rows.toSorted((a,b)=>b.start_date.localeCompare(a.start_date)).map(r=><tr key={r.id}>{names&&<td>{names[r.employee_id]}</td>}<td>{r.kind==='BIRTHDAY'?'생일 · ':''}{UNITS[r.unit]}</td><td>{r.start_date}</td><td>{r.end_date}</td><td>{r.days}일</td><td><LeaveBadge status={r.status}/></td><td>{r.created_at.slice(0,10)}</td><td><Link href={'/leave/requests/'+r.id}>상세 보기</Link></td></tr>)}</tbody></table>{!rows.length&&<p className="empty-state">휴가 신청 내역이 없습니다.</p>}</div>;}
/** LedgerView: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
async function LedgerView({id,year}:{id:string;year:number}){const rows=await ledger(id,year);return <section className="surface leave-ledger"><h2>휴가 원장 · 변경 이력</h2><div className="table-scroll"><table className="asset-table"><thead><tr><th>처리일</th><th>구분</th><th>차감 재원</th><th>증감 일수</th><th>사유</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.occurred_at.slice(0,10)}</td><td>{EVENT_LABELS[r.event_type]}</td><td>{BUCKETS[r.bucket as keyof typeof BUCKETS]} · {r.year}</td><td>{Number(r.amount_delta)>0?'+':''}{r.amount_delta}일</td><td>{r.note||'휴가 신청 처리'} {r.request_id&&<Link href={'/leave/requests/'+r.request_id}>신청 보기</Link>}</td></tr>)}</tbody></table></div>{!rows.length&&<p className="empty-state">원장 기록이 없습니다. 관리자에게 연차 부여 내역을 확인해 주세요.</p>}</section>;}
/** Detail: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
async function Detail({record,principal}:{record:LeaveRequest;principal:Principal}){
 const project=record.birthday_project_id?(await readRows<{name:string}>('project','name',{id:record.birthday_project_id}))[0]:null;
 const events=await history(record.id),review=can(principal,'TEAM_LEAVE_APPROVE')&&await leaveRpc<boolean>('leave_reviewer',{p_employee:record.employee_id});
 return <div className="leave-detail"><dl><dt>휴가 유형</dt><dd>{record.kind==='BIRTHDAY'?'생일 · ':''}{UNITS[record.unit]}</dd><dt>휴가 기간</dt><dd>{record.start_date} – {record.end_date}</dd><dt>사용 일수</dt><dd>{record.days}일</dd><dt>상태</dt><dd><LeaveBadge status={record.status}/></dd>{record.birthday_exception&&<><dt>예외 근거 프로젝트</dt><dd>{project?.name||'연결된 프로젝트'} · 별도 승인자 검토</dd></>}{record.exception_reason&&<><dt>프로젝트 예외 사유</dt><dd>{record.exception_reason}</dd></>}<dt>신청 사유</dt><dd className="prose-body">{record.reason||'—'}</dd>{record.past_reason&&<><dt>미리 신청하지 못한 사유</dt><dd className="prose-body">{record.past_reason}</dd></>}</dl>
 {review&&record.status==='PENDING'&&<DecisionForm key={record.version} items={[{id:record.id,version:record.version}]}/>}
 {review&&record.status==='APPROVED'?<DecisionForm key={record.version} items={[{id:record.id,version:record.version}]} cancel/>:record.status==='APPROVED'&&<p className="asset-notice">승인된 휴가는 직접 취소할 수 없습니다. 팀장 또는 관리자에게 요청해 주세요.</p>}
 {record.status==='REJECTED'&&<p className="asset-notice">거절된 신청은 변경할 수 없습니다. 필요한 경우 새로 신청해 주세요.</p>}
 <h3>처리 이력</h3><ol className="asset-history">{events.map(e=><li key={e.id}>{EVENT_LABELS[e.action]} · {e.occurred_at.slice(0,10)}{e.note&&<p className="prose-body">{e.note}</p>}</li>)}</ol></div>;
}
/** LeaveScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function LeaveScreen({mode,id,query,principal}:{mode:'overview'|'request'|'requests'|'approvals'|'calendar'|'admin';id?:string;query:SearchParams;principal:Principal}){
 const date=await today(),year=yearFor(query,date);
 if(mode==='calendar'){
  const value=String(query.month||date.slice(0,7));if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)||Number(value.slice(0,4))<1900)notFound();
  const holidayRows=(await holidayData()).holidays.filter(h=>h.active);
  const rows=await calendar(value+'-01'),first=new Date(value+'-01T00:00:00Z'),offset=(first.getUTCDay()+6)%7,last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  return <><Heading title="팀 휴가 캘린더" description="같은 소속 팀의 승인된 휴가입니다. 동료의 신청 사유는 제공하지 않습니다."/><form className="birthday-year"><label htmlFor="leave-month">월</label><input id="leave-month" type="month" name="month" defaultValue={value}/><button className="button">조회</button></form><section className="surface leave-calendar" aria-label="팀 휴가 달력"><div className="leave-weekdays">{['월','화','수','목','금','토','일'].map(d=><strong key={d}>{d}</strong>)}</div><div className="leave-calendar-grid">{Array.from({length:Math.ceil((offset+last)/7)*7},(_,i)=>{const day=i-offset+1,valid=day>0&&day<=last,key=value+'-'+String(day).padStart(2,'0');return <div className={i%7>=5?'weekend':''} key={i}>{valid&&<><time dateTime={key}>{day}</time>{holidayRows.filter(h=>h.day===key).map(h=><span className="muted" key={h.id}> · {h.name}</span>)}{i%7<5&&rows.filter(r=>r.start_date<=key&&r.end_date>=key&&(!r.work_dates||r.work_dates.includes(key))).map((r,j)=><span className="leave-calendar-event" key={j}>{r.name} · {UNITS[r.unit]}</span>)}</>}</div>;})}</div></section></>;
 }
 if(mode==='admin'){
  await requireCapability('LEAVE_MANAGE');const staff=await people(),nameMap=Object.fromEntries(staff.map(p=>[p.id,p.name]));
  if(id){const person=staff.find(p=>p.id===id);if(!person)notFound();const data=await summary(id,year);return <><Heading title={person.name+' · 휴가 관리'} description="수동 조정과 휴가 원장을 확인합니다."/><Saved query={query}/><Year year={year}/><SummaryCards data={data} sources={await leaveRpc<Source[]>('leave_sources',{p_employee:id,p_year:year})} rows={(await requests(id)).filter(r=>r.start_date.startsWith(String(year)))}/><SourceManager key={data.version+':'+year} data={data} sources={await leaveRpc<Source[]>('leave_sources',{p_employee:id,p_year:year})}/><SourceView id={id} year={year}/><LedgerView id={id} year={year}/><RequestTable rows={(await requests(id)).filter(r=>r.start_date.startsWith(String(year)))} names={nameMap}/></>;}
  const search=String(query.q||''),department=String(query.department||''),departments=await readRows<{id:string;name:string}>('organization','id,name');
  const visible=staff.filter(p=>p.name.includes(search)&&(!department||p.department_id===department)),data=await Promise.all(visible.map(p=>summary(p.id,year)));
  const review=await Promise.all(visible.map(async(p,i)=>balanceExperience(await leaveRpc<Source[]>('leave_sources',{p_employee:p.id,p_year:year}),[],data[i].as_of)));
  return <><Heading title="휴가 관리" description="직원별 휴가 재원과 관리자 조정 이력을 관리합니다."/><Year year={year}/><PromotionGuide/><aside className="asset-notice"><strong>관리자 수동 조정</strong><p>확인된 연차를 부여하거나 0.5일 단위로 조정하세요. 사유와 처리 이력은 원장에 보존됩니다. 미사용·기간 종료 예정 재원의 사용계획을 확인하되, 법정 사용촉진 완료·권리 소멸·임금 정산으로 처리하지 않습니다.</p></aside><form className="asset-filters"><input type="hidden" name="year" value={year}/><input aria-label="직원 검색" name="q" defaultValue={search} placeholder="직원 이름 검색"/><select aria-label="소속 필터" name="department" defaultValue={department}><option value="">전체 소속</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select><button className="button">검색</button></form><div className="surface table-scroll"><table className="asset-table"><thead><tr><th>직원</th><th>소속</th><th>재직 상태</th><th>부여·조정</th><th>사용</th><th>잔여 휴가</th><th>60일 내 기간 종료</th><th>기간 미확정</th><th>관리</th></tr></thead><tbody>{visible.map((p,i)=><tr key={p.id}><td>{p.name}</td><td>{departments.find(d=>d.id===p.department_id)?.name||'미배정'}</td><td>{p.employment_status}</td><td>{data[i].adjusted}일</td><td>{data[i].used}일</td><td>{data[i].balance}일</td><td>{review[i].expiring}일</td><td>{review[i].unknown}일</td><td><Link href={'/admin/leave/'+p.id+'?year='+year}>조정 · 원장</Link></td></tr>)}</tbody></table>{!visible.length&&<p className="empty-state">검색 결과가 없습니다.</p>}</div></>;
 }
 if(mode==='approvals'){
  await requireCapability('TEAM_LEAVE_APPROVE');const rows=await requests(),staff=await people(),names=Object.fromEntries(staff.map(p=>[p.id,p.name])),pending=rows.filter(r=>r.status==='PENDING');
  const selected=typeof query.request==='string'?await requestDetail(query.request):null;
  if(selected&&!await leaveRpc<boolean>('leave_reviewer',{p_employee:selected.employee_id}))notFound();
  return <><Heading title="휴가 승인" description="팀원들이 신청한 휴가를 확인하고 승인 또는 거절합니다."/><aside className="asset-notice warning leave-pending"><Image src="/figma/LeaveClock.svg" width={18} height={18} alt=""/>승인 대기 중인 휴가가 {pending.length}건 있습니다.</aside><ApprovalTable key={pending.map(r=>r.id+':'+r.version).join(',')} rows={pending} names={names}/><h2>최근 처리 내역</h2><RequestTable rows={rows.filter(r=>r.status!=='PENDING').toSorted((a,b)=>(b.decided_at||'').localeCompare(a.decided_at||'')).slice(0,5)} names={names}/><p className="muted">팀장 본인의 휴가는 별도 승인 없이 자동 승인됩니다.</p>{selected&&<LeaveDrawer><h3>{names[selected.employee_id]}</h3><Detail record={selected} principal={principal}/></LeaveDrawer>}</>;
 }
 if(id){const record=await requestDetail(id);return <><Heading title="휴가 신청 상세" description="신청 내용과 처리 이력을 확인합니다."/><Saved query={query}/><section className="surface leave-form"><Detail record={record} principal={principal}/></section></>;}
 const own=await ownEmployee();if(!own)return <section className="surface empty-state"><h1>직원 정보 연결이 필요합니다</h1><p>관리자에게 계정과 직원 정보 연결을 요청해 주세요.</p></section>;
 const data=await summary(own,year);
 if(mode==='request'){const hd=await holidayData();const sources=[...new Map((await Promise.all(hd.years.map(y=>leaveRpc<Source[]>('leave_sources',{p_employee:own,p_year:y.year})))).flat().map(s=>[s.id,s])).values()];const projects=await leaveRpc<{id:string;name:string}[]>('own_project_catalog',{});return <><Heading title="휴가 신청" description="연차 또는 오전·오후 반차를 신청합니다."/><div className="leave-columns"><RequestForm {...hd} today={date} sources={sources} projects={projects}/><aside className="surface leave-form"><h2>현재 내 휴가 잔여 현황</h2><p>사용 가능 휴가 <strong>{data.balance}일</strong></p><p className="muted">원장 잔액과 실제 사용 가능한 잔액은 다를 수 있습니다. 선택한 날짜에 유효한 부여 내역만 사용합니다. 연도를 넘는 휴가는 연도별로 나누어 신청하세요.</p><p className="asset-notice">과거 날짜도 신청할 수 있습니다. 미리 신청하지 못한 사유를 입력해 주세요.</p></aside></div></>;}
 const rows=(await requests(own)).filter(r=>r.start_date.startsWith(String(year)));
 return <><Heading title={mode==='overview'?'내 휴가':'휴가 신청 내역'} description="잔여 휴가 현황과 신청·처리 이력을 확인합니다." request/><Saved query={query}/><Link className="button" href="/leave/weekend-work">주말근무 기록</Link><Year year={year}/><SummaryCards data={data} sources={await leaveRpc<Source[]>('leave_sources',{p_employee:own,p_year:year})} rows={rows}/><RequestTable rows={rows}/><SourceView id={own} year={year}/><LedgerView id={own} year={year}/><aside className="asset-notice"><strong>연차 안내</strong><p>확인된 연차 부여 내역은 관리자가 원장에 반영합니다. 잔여 일수에 차이가 있으면 관리자에게 문의해 주세요. 대체휴가 → 이월연차 → 당해연차 순으로 차감하며 생일 반차는 별도 연 0.5일입니다. 생일 반차는 다음 해로 누적되지 않습니다.</p></aside></>;
}
