import {formatMoney} from '@/lib/money';
/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 project, expense_migration_project_event.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ExpenseList, ExpenseEditor, ExpenseDetail, ExpenseImport의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {requireCapability} from '@/lib/auth/access';
import {can} from '@/lib/permissions';
import {employeeClient} from '@/lib/employees/data';
import { LegacyExpenseReview } from './legacy-review';
import { StatusTag } from '@/components/ui/primitives';
import { expenseMigrationBatches, ownPaymentCards, ownRoutePresets } from '@/lib/expenses/data';
import { ExpenseGrid } from './grid';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { expenseData, expenseDetail, expenseOptions, expenseRows } from '@/lib/expenses/data';
import { PURPOSES, STATUS, type Claim, type Item } from '@/lib/expenses/types';
import { localDate, claimProblems, deadline, editable, itemProblems, today } from '@/lib/expenses/validation';
import type { SearchParams } from '@/lib/employees/data';
import { ClaimAction, ExpenseForm, ImportForm } from './forms';
/** money: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
const money=(v:number)=>`₩${formatMoney(v)}`;
/** Policy: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function Policy(){return <aside className="surface expense-policy"><h2>경비 등록 안내</h2><dl><dt>야근식대</dt><dd>10,000원 초과 시 확인 필요</dd><dt>회식비</dt><dd>월 3만원/인, 참석자 필수</dd><dt>택시비</dt><dd>대표 승인 하에 가능 (회사 정책)</dd><dt>증빙</dt><dd>영수증/PDF 필수</dd><dt>마감</dt><dd>다음 달 첫째 주 주말</dd></dl></aside>;}
/** LockPolicy: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function LockPolicy(){return <div className="expense-info"><strong>지급일: 매월 15일</strong><p>제출 후에도 지급일(15일)까지 수정할 수 있습니다. 지급 처리·잠금 또는 지급 기간 종료 후에는 읽기 전용입니다. 별도 승인/반려 기능은 운영하지 않습니다.</p></div>;}
/** Badge: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function Badge({claim}:{claim:Claim}){return <StatusTag status={claim.status}>{claim.status==='SUBMITTED'&&claim.payment_date&&today()>claim.payment_date?'제출완료 · 잠금':STATUS[claim.status]}</StatusTag>;}
/** ExpenseList: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function ExpenseList({query,admin=false}:{query:SearchParams;admin?:boolean}) {
 const month=typeof query.month==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(query.month)?query.month:today().slice(0,7);
 const [options,adminData,batches]=await Promise.all([expenseOptions(),admin?expenseData(true,{month,employee:typeof query.employee==='string'?query.employee:undefined,attachments:false}):Promise.resolve(null),admin?expenseMigrationBatches():Promise.resolve([])]);
 if(!admin){
  const [history,routes,cards]=await Promise.all([
   options.selfId?expenseRows<Pick<Claim,'id'|'usage_month'|'status'>>('expense_claim','id,usage_month,status',{employee_id:options.selfId}):Promise.resolve([]),
   ownRoutePresets(),ownPaymentCards(),
  ]);
  const current=history.find(c=>c.usage_month.slice(0,7)===month),detail=current?await expenseDetail(current.id):null;
  if(detail?.claim.status==='LEGACY')return <LegacyExpenseReview claim={detail.claim} items={detail.items} history={history}/>;
  return <ExpenseGrid initialRoutes={routes} history={history.map(c=>({month:c.usage_month.slice(0,7),status:c.status}))} initialCards={cards} accounts={options.accounts} key={month} month={month} initialClaim={detail?.claim} initialItems={detail?.items||[]} initialAttachments={detail?.attachments||[]} employees={options.employees.filter(e=>e.employment_status==='ACTIVE')} projects={options.projects}/>;
 }
 const data=adminData!;
 const employee=typeof query.employee==='string'?query.employee:'';const status=typeof query.status==='string'?query.status:'';
 const source=typeof query.source==='string'?query.source:'';const review=query.review==='REVIEW';const type=typeof query.type==='string'?query.type:'';const project=typeof query.project==='string'?query.project:'';
 const matchingItems=data.items.filter(i=>(!type||i.expense_type===type)&&(!project||i.project_id===project)&&(!review||i.legacy_source?.review_status==='REVIEW'));
 const claims=data.claims.filter(c=>c.usage_month.slice(0,7)===month&&(!admin||!employee||c.employee_id===employee)&&(!status||c.status===status)&&(!source||(source==='LEGACY_IMPORT'?c.status==='LEGACY':c.status!=='LEGACY'))&&(!(type||project||review)||matchingItems.some(i=>i.claim_id===c.id))&&(query.validation!=='WARNING'||data.items.some(i=>!i.legacy_source&&i.claim_id===c.id&&itemProblems(i,data.items.filter(other=>other.claim_id===c.id)).some(p=>p.severity==='WARNING'))));const ids=new Set(claims.map(c=>c.id));const items=matchingItems.filter(i=>ids.has(i.claim_id));
 const roster=options.employees.filter(e=>(!employee||e.id===employee)&&(!(status||source||review||type||project||query.validation==='WARNING')||claims.some(c=>c.employee_id===e.id)));
 const pageSize=50,pageCount=Math.max(1,Math.ceil(roster.length/pageSize)),page=Math.min(pageCount,typeof query.page==='string'&&/^[1-9]\d{0,5}$/.test(query.page)?Number(query.page):1);
 const pageHref=(target:number)=>'?'+new URLSearchParams({month,employee,status,source,review:review?'REVIEW':'',type,project,validation:query.validation==='WARNING'?'WARNING':'',page:String(target)});
 const submitted=claims.filter(c=>['SUBMITTED','LOCKED','PAID'].includes(c.status));const title=admin?'경비 관리':'내 경비';
 return <><div className="page-heading heading-row"><div><h1>{title}</h1><p>{admin?'직원 경비 제출 현황을 확인하고 세무사 전달용 Excel을 다운로드합니다.':'내가 등록한 경비와 이번 달 제출 현황을 확인합니다.'}</p></div>{admin?<div className="button-row"><a className="button primary" href={`/api/expenses/export?month=${month}&employee=${employee}`}>Excel 다운로드</a><a className="button" href={'/api/expenses/export?'+new URLSearchParams({month,employee,source:'LEGACY_IMPORT',type,project,review:review?'REVIEW':''})}>과거 이관 검토 Excel</a></div>:<Link className="button primary" href="/expenses/new">경비 등록</Link>}</div>
 <div className="expense-summary">{(admin?[['제출 직원',`${new Set(submitted.map(c=>c.employee_id)).size}명`],['미제출',`${roster.filter(e=>e.employment_status==='ACTIVE'&&!submitted.some(c=>c.employee_id===e.id)&&!claims.some(c=>c.employee_id===e.id&&c.status==='LEGACY')).length}명`],['조회 금액 · 이관 포함, 지급액 아님',money(items.reduce((s,i)=>s+i.amount,0))]]:[['이번 달 제출',money(items.filter(i=>submitted.some(c=>c.id===i.claim_id)).reduce((s,i)=>s+i.amount,0))],['등록 건수',`${items.length}건`],['제출 마감',deadline(month)]]).map(([label,value])=><div className="surface" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
 {!admin&&<div className="expense-warning"><strong>{month} 사용 경비 · {deadline(month)} 제출 마감</strong><p>마감 이후에도 제출할 수 있습니다. 2개월 이상 소급 청구 시 사유를 입력해 주세요.</p></div>}
 <form className="surface expense-filters"><label>사용월<input name="month" type="month" defaultValue={month}/></label>{admin&&<label>직원<select name="employee" defaultValue={employee}><option value="">전체 직원</option>{options.employees.map(e=><option value={e.id} key={e.id}>{e.name}</option>)}</select></label>}<label>상태<select name="status" defaultValue={status}><option value="">전체</option>{Object.entries(STATUS).map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label><label>검증 상태<select name="validation" defaultValue={query.validation==='WARNING'?'WARNING':''}><option value="">전체</option><option value="WARNING">Warning 있음</option></select></label><label>등록 경로<select name="source" defaultValue={source}><option value="">전체</option><option value="HR_SYSTEM">신규 등록</option><option value="LEGACY_IMPORT">과거 이관</option></select></label><label>이관 검토<select name="review" defaultValue={review?'REVIEW':''}><option value="">전체</option><option value="REVIEW">검토 필요</option></select></label><label>경비 유형<select name="type" defaultValue={type}><option value="">전체</option>{Object.entries(PURPOSES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>프로젝트<select name="project" defaultValue={project}><option value="">전체</option>{options.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button className="button">조회</button></form>
 <section className="surface table-scroll expense-list-table">{admin?<table className="project-table"><thead><tr>{['직원','사용월','제출일','건수','금액','Warning','수정 가능','상태','관리'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{roster.slice((page-1)*pageSize,page*pageSize).map(e=>{const c=claims.find(c=>c.employee_id===e.id),list=items.filter(i=>i.claim_id===c?.id);if(!c&&(status||source||review||type||project||query.validation==='WARNING'))return null;return <tr key={e.id}><td><strong>{e.name}</strong></td><td>{month}</td><td>{c?.submitted_at?localDate(c.submitted_at):'—'}</td><td>{list.length||'—'}</td><td>{money(list.reduce((s,i)=>s+i.amount,0))}</td><td>{list.reduce((s,i)=>s+(i.legacy_source?[]:itemProblems(i,list)).filter(p=>p.severity==='WARNING').length,0)}</td><td>{c?.status==='LEGACY'?'읽기 전용 · 지급 미확인':c?.payment_date?`${c.payment_date}까지`:'지급 전'}</td><td>{c?<Badge claim={c}/>:<span className="expense-badge warning">미제출</span>}</td><td>{c&&<Link href={`/admin/expenses/${c.id}`}>보기</Link>}</td></tr>;})}</tbody></table>:items.length?<table className="project-table"><thead><tr>{['사용일','구분','사용처','금액','프로젝트/출장','증빙','상태','관리'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{items.map(i=>{const c=claims.find(c=>c.id===i.claim_id)!;return <tr key={i.id}><td>{i.usage_date}</td><td>{PURPOSES[i.expense_type]}</td><td><strong>{i.merchant}</strong></td><td>{money(i.amount)}</td><td>{i.trip_context||options.projects.find(p=>p.id===i.project_id)?.name||'—'}</td><td><a href={`/api/expenses/receipts/${i.attachment_id}`}>증빙</a></td><td><Badge claim={c}/></td><td><Link href={`/expenses/${c.id}`}>보기</Link></td></tr>;})}</tbody></table>:<div className="empty-state"><h2>이번 달 등록한 경비가 없습니다</h2><p>직접 등록하거나 공식 Excel 템플릿으로 가져오세요.</p><Link className="button" href="/expenses/upload">Excel 업로드</Link></div>}</section>
 {admin&&pageCount>1&&<nav aria-label="경비 직원 목록 페이지" className="button-row">{page>1&&<Link className="button" href={pageHref(page-1)}>이전</Link>}<span>{page} / {pageCount} · {roster.length}명 (요약은 전체 조회 조건 기준)</span>{page<pageCount&&<Link className="button" href={pageHref(page+1)}>다음</Link>}</nav>}
 {!admin&&claims.map(c=><div className="expense-month-link" key={c.id}><Link href={`/expenses/${c.id}`}>{month} 월 경비 상세 / 제출</Link></div>)}<LockPolicy/>{batches.length>0&&<details className="surface"><summary>과거 경비 이관 이력 ({batches.length}건)</summary><div className="table-scroll"><table className="project-table"><thead><tr><th>배치 ID</th><th>반영 시각</th><th>상태</th><th>원본 해시</th><th>근거</th></tr></thead><tbody>{batches.map(b=><tr key={b.id}><td>{b.id}</td><td>{b.applied_at}</td><td>{b.rolled_back_at?'취소됨':'반영 · 검토 필요'}</td><td>{b.source_hash}</td><td>{b.reason}</td></tr>)}</tbody></table></div></details>}</>;
}
/** ExpenseEditor: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function ExpenseEditor({id,query}:{id?:string;query:SearchParams}) {
 const options=await expenseOptions();let claim:Claim|undefined,item:Item|undefined;
 if(id){const claimId=typeof query.claim==='string'?query.claim:'';const detail=await expenseDetail(claimId);claim=detail.claim;item=detail.items.find(i=>i.id===id);if(!item||!editable(claim))notFound();}
 return <><div className="page-heading"><h1>{item?'경비 수정':'경비 등록'}</h1><p>개인카드로 사용한 경비를 직접 등록합니다.</p></div>{!options.selfId?<section className="surface empty-state"><h2>직원 계정 연결이 필요합니다</h2><p>관리자에게 직원 프로필과 로그인 계정 연결을 요청해 주세요.</p></section>:<div className="expense-entry-layout"><section className="surface"><ExpenseForm claim={claim} item={item} employees={options.employees.filter(e=>e.employment_status==='ACTIVE')} projects={options.projects}/></section><Policy/></div>}</>;
}
/** ExpenseDetail: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function ExpenseDetail({id,query,admin=false}:{id:string;query:SearchParams;admin?:boolean}) {
 const [{claim,items,attachments},options]=await Promise.all([expenseDetail(id,admin),expenseOptions()]);const person=options.employees.find(e=>e.id===claim.employee_id);
 if(claim.status==='LEGACY'){
  const principal=await requireCapability('EMPLOYEE_ACCESS');let mapping;
  if(admin&&can(principal,'PROJECT_MANAGE')){
   const db=await employeeClient();const [projects,events]=await Promise.all([db.from('project').select('id,name').eq('catalog_visible',true).order('name'),db.from('expense_migration_project_event').select('item_id,project_id,previous_project_id,recorded_at,reason').in('item_id',items.map(i=>i.id)).order('recorded_at')]);
   if(projects.error||events.error)throw new Error('프로젝트 검토 정보를 불러오지 못했습니다.');mapping={projects:projects.data,events:events.data};
  }
  return <LegacyExpenseReview claim={claim} items={items} admin={admin} mapping={mapping}/>;
 }
 const problems=[...claimProblems(claim.usage_month,claim.late_reason,claim.submitted_at?localDate(claim.submitted_at):undefined),...items.flatMap(i=>itemProblems(i,items))];
 return <><div className="page-heading heading-row"><div><h1>{claim.usage_month.slice(0,7)} 경비 상세</h1><p>{person?.name} · 합계 {money(items.reduce((s,i)=>s+i.amount,0))} · <Badge claim={claim}/></p></div><Link className="button" href={`${admin?'/admin':''}/expenses?month=${claim.usage_month.slice(0,7)}`}>목록</Link></div>{query.saved&&<p className="success-banner" role="status">저장했습니다.</p>}
 {admin&&<ExpenseGrid accounts={options.accounts} month={claim.usage_month.slice(0,7)} initialClaim={claim} initialItems={items} initialAttachments={attachments} employees={options.employees} projects={options.projects} admin employeeName={person?.name}/>}
 {problems.map((p,n)=><div key={n} className={p.severity==='ERROR'?'form-error':'expense-warning'}><strong>{p.severity==='ERROR'?'Error':'Warning'}</strong><p>{p.message}</p></div>)}
 {items.map(i=><section className="surface expense-item-card" key={i.id}><div className="heading-row"><div><h2>{PURPOSES[i.expense_type]} · {i.merchant}</h2><p>{i.usage_date} · {i.description}</p></div><strong>{money(i.amount)}</strong></div><p>{i.payment_method==='PERSONAL_CARD'?'개인카드':'현금'} · {i.evidence_type} {admin&&`· ${i.account_category}`}</p>{i.trip_context&&<p>프로젝트/출장: {i.trip_context}</p>}{i.vehicle&&<p>{i.vehicle.origin} → {i.vehicle.destination} · {money(i.vehicle.one_way_amount)} × {i.vehicle.trip_count}회 = {money(i.raw_amount??i.vehicle.one_way_amount*i.vehicle.trip_count)}{i.amount!==(i.raw_amount??i.vehicle.one_way_amount*i.vehicle.trip_count)&&<> · 청구액 {money(i.amount)} (10원 미만 절사)</>}</p>}{i.attendees.length>0&&<p>참석자: {i.attendees.map(a=>`${options.employees.find(e=>e.id===a.employee_id)?.name||a.employee_id} (${money(a.allocated_amount)})`).join(', ')}</p>}{i.notes&&<p className="preserve-lines">{i.notes}</p>}{i.import_filename&&<p className="muted">{i.import_filename} · {i.import_origin}</p>}<div className="heading-row"><a href={`/api/expenses/receipts/${i.attachment_id}`}>{attachments.find(a=>a.id===i.attachment_id)?.filename||'증빙'} 다운로드</a>{!admin&&editable(claim)&&<Link className="button" href={`/expenses/items/${i.id}/edit?claim=${claim.id}`}>수정</Link>}</div></section>)}
 <section className="surface expense-item-card"><h2>제출 / 지급 내역</h2><p>제출일: {claim.submitted_at?localDate(claim.submitted_at):'미제출'} · 지급 예정일: {claim.payment_date||'제출 시 결정'} · 잠금일: {claim.locked_at?localDate(claim.locked_at):'—'}</p>{claim.late_reason&&<p>소급 사유: {claim.late_reason}</p>}{!admin&&editable(claim)&&items.length>0&&<ClaimAction claim={claim} action="SUBMIT"/>}{admin&&claim.status==='SUBMITTED'&&<ClaimAction claim={claim} action="LOCK"/>}{admin&&['SUBMITTED','LOCKED'].includes(claim.status)&&<ClaimAction claim={claim} action="PAY"/>}{!editable(claim)&&<p className="expense-info">{claim.status==='SUBMITTED'&&!claim.locked_at?'지급 기간이 종료되었습니다. 경비와 증빙은 읽기 전용입니다.':'지급 기간이 잠겼습니다. 경비와 증빙은 읽기 전용입니다.'}</p>}</section><LockPolicy/></>;
}
/** ExpenseImport: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function ExpenseImport(){return <><div className="page-heading heading-row"><div><h1>Excel 업로드</h1><p>공식 경비 템플릿을 업로드하고 등록 전 검증 결과를 확인합니다.</p></div><a className="button primary" download href="/api/expenses/template">템플릿 다운로드</a></div><ImportForm/></>;}
