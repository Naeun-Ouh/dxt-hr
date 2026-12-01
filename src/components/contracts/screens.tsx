/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 current_employee_id.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: EmployeeContractTab, ContractsScreen의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {seoulDate,overdue} from '@/lib/contracts/register';
import { DisclosurePanel } from '@/components/ui/workspace';
import { ContractRegister } from './register';
import { PageHeader, SectionCard, StatusTag } from '@/components/ui/primitives';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { can,type Principal } from '@/lib/permissions';
import { contractList,contractDetail,contractTemplates } from '@/lib/contracts/data';
import {companySeals} from '@/lib/contracts/seals';
import { employeeClient,organizations } from '@/lib/employees/data';
import { readRows } from '@/lib/operations/data';
import { STATUS_LABELS,seoulTime,type Contract,type ContractStatus } from '@/lib/contracts/types';
import { ContractControl,ContractCreate,ContractRevision,TemplateCreate,ContractViewed,ContractDueDate } from './forms';
/** Status: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function Status({status}:{status:ContractStatus}){return <StatusTag status={status}>{STATUS_LABELS[status]}</StatusTag>;}
/** ContractTable: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function ContractTable({rows,admin}:{rows:Contract[];admin:boolean}){return <section className="employee-table-container"><div className="table-scroll"><table className="employee-table"><thead><tr><th>직원 / 이메일</th><th>상태</th><th>버전</th><th>생성일 (서울)</th><th>다음 단계</th></tr></thead><tbody>{rows.map(c=><tr key={c.id}><td><strong>{c.employee_snapshot.name}</strong><small className="contract-email">{c.employee_snapshot.email}</small></td><td><Status status={c.status}/></td><td>v{c.current_version}</td><td>{seoulTime(c.created_at)}</td><td><Link className="text-link" href={`${admin?'/admin/contracts':'/contracts/me'}/${c.id}`}>{c.status==='DRAFT'||c.status==='READY_TO_SEND'?'발송 전 검토':c.status==='COMPLETED'?'완료 문서 보기':'상세 보기'} →</Link></td></tr>)}</tbody></table></div>{!rows.length&&<p className="table-empty">등록된 근로계약이 없습니다.</p>}</section>;}
/** EmployeeContractTab: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function EmployeeContractTab({id,principal}:{id:string;principal:Principal}){const own=(await (await employeeClient()).rpc('current_employee_id')).data===id;const admin=can(principal,'EMPLOYMENT_CONTRACT_MANAGE');if(!own&&!admin)notFound();return <ContractTable rows={await contractList(admin,id)} admin={admin}/>;}
/** Stepper: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function Stepper({c}:{c:Contract}){
 const stage=c.completed_at?4:c.employee_signed_at?3:c.sent_at?2:c.status==='READY_TO_SEND'?1:0;
 const terminal=c.status==='CANCELLED'||c.status==='DECLINED';
 return <ol className="contract-stepper" aria-label="계약 진행 단계">{['초안 작성','발송 준비','서명 요청','직원 서명','보관 완료'].map((label,i)=><li key={label} className={i<stage?'done':i===stage?'current':''} aria-current={!terminal&&i===stage?'step':undefined}><span>{i<stage?'✓':i+1}</span><strong>{label}</strong></li>)}</ol>;
}
const eventLabels:Record<string,string>={CREATED:'계약 생성',REVISED:'새 버전 작성',READY_TO_SEND:'발송 준비',SENT:'서명 요청',VIEWED:'직원 열람',EMPLOYEE_SIGNED:'직원 서명',COMPANY_SIGNED:'회사 서명',COMPLETED:'PDF 보관 완료',CANCELLED:'계약 취소',DECLINED:'서명 거절',DUE_DATE_UPDATED:'서명 기한 변경'};
/** ContractsScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function ContractsScreen({admin=false,id,principal}:{admin?:boolean;id?:string;principal:Principal}){
 if(id){
 const {c,body,version,signatures,events,own,privateAccess,reason}=await contractDetail(id);
 if(!admin&&!own)notFound();
 const company=signatures.find(s=>s.party==='COMPANY'),canSign=admin&&can(principal,'EMPLOYMENT_CONTRACT_COMPANY_SIGN');
 const seal=canSign&&c.status==='EMPLOYEE_SIGNED'&&!c.company_signed_at?(await companySeals()).find(s=>s.active):undefined;
 const control=(action:string,label:string,sign=false)=><ContractControl key={action} id={id} version={c.current_version} hash={version?.body_sha256} action={action} label={label} sign={sign}/>;
 const draft=['DRAFT','READY_TO_SEND'].includes(c.status),terminal=['CANCELLED','DECLINED'].includes(c.status);
 return <div className="contracts-workspace">{own&&c.status==='SENT'&&<ContractViewed id={id} version={c.current_version}/>}
 <PageHeader title={<>{c.employee_snapshot.name} · 근로계약</>} description={<>{STATUS_LABELS[c.status]} · 버전 {c.current_version} · 시각은 서울 기준입니다.</>}><Link className="text-link" href={admin?'/admin/contracts':'/contracts/me'}>← 계약 목록</Link></PageHeader>
 <SectionCard className="contract-summary"><div className="contract-section-heading"><div><span className="contract-eyebrow">DXT · EMPLOYMENT AGREEMENT</span><h2>{c.employee_snapshot.name}님의 근로계약</h2></div><Status status={c.status}/></div><dl className="contract-summary-facts">{[['부서 / 직책',[c.employee_snapshot.department,c.employee_snapshot.title].filter(Boolean).join(' / ')],['회사 이메일',c.employee_snapshot.email],['입사일',c.employee_snapshot.hire_date],['문서 버전',`v${c.current_version}`]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'—'}</dd></div>)}</dl><Stepper c={c}/></SectionCard>
 <p className="info-notice">서명 요청일 {seoulTime(c.sent_at)} · 서명 기한 {c.signing_due_date||'미설정'}{overdue({status:c.status,dueDate:c.signing_due_date,companySignedAt:c.company_signed_at},seoulDate(new Date().toISOString()))?' · 기한 초과 (서명 가능)':''}</p>
 {reason&&<SectionCard><h2>비공개 {c.status==='DECLINED'?'거절':'취소'} 사유</h2><p className="prose-body">{reason}</p></SectionCard>}
 {terminal&&<p className="info-notice">{STATUS_LABELS[c.status]}된 계약입니다. 이 문서에는 더 이상 서명할 수 없습니다.</p>}
 {c.status==='COMPLETED'&&<section className="contract-completion"><span className="contract-complete-icon" aria-hidden="true">✓</span><div><h2>서명이 완료되어 안전하게 보관되었습니다</h2><p>직원 서명 {seoulTime(c.employee_signed_at)} · 회사 서명 {seoulTime(c.company_signed_at)}</p><p>완료 문서는 변경되지 않으며, 다운로드 시 저장된 문서 지문으로 무결성을 확인합니다.</p></div></section>}
 <div className="contract-detail-layout"><div className="contract-document-column">
 {privateAccess?<section className="contract-paper" aria-label="근로계약 문서"><div className="contract-paper-heading"><span>DXT</span><small>근로계약 · v{c.current_version}</small></div><h2>{draft?'발송 전 미리보기':'근로계약서'}</h2><p className="contract-paper-subtitle">{c.employee_snapshot.name} · {c.employee_snapshot.department||'미배정'} · {c.employee_snapshot.title}</p><div className="contract-document">{body}</div><div className="contract-paper-signatures"><div><small>직원</small><strong>{c.employee_snapshot.name}</strong><span>{c.employee_signed_at?seoulTime(c.employee_signed_at):'서명 대기'}</span></div><div><small>회사</small><strong>{company?.company_name||'DXT'}{company?.representative_name?` · ${company.representative_name}`:''}</strong><span>{c.company_signed_at?seoulTime(c.company_signed_at):'직원 서명 후 회사 서명'}</span>{company?.company_seal_id&&<span>회사 직인은 완료 PDF에 포함됩니다.</span>}</div></div><footer>계약 생성 당시의 직원 정보와 본문을 보존합니다.<br/>문서 번호 {c.id}</footer></section>:<SectionCard className="contract-panel"><h2>계약 열람 권한</h2><p className="info-notice">본문과 서명·PDF는 직원 본인, 대표, 지정 민감정보 관리자만 열람할 수 있습니다.</p></SectionCard>}
 {admin&&can(principal,'EMPLOYMENT_CONTRACT_PRIVATE_ACCESS')&&draft&&body&&<ContractRevision key={`${id}:${c.current_version}`} id={id} version={c.current_version} body={body}/>}
 </div><aside className="contract-signing-sidebar"><SectionCard className="contract-panel contract-action-card"><span className="contract-eyebrow">{c.status==='COMPLETED'?'ARCHIVED DOCUMENT':canSign&&c.status==='EMPLOYEE_SIGNED'?'COMPANY SIGNATURE':'NEXT STEP'}</span><h2>{c.status==='COMPLETED'?'완료 문서':draft?'발송 전 검토':canSign&&c.status==='EMPLOYEE_SIGNED'?'회사 서명 확인':'계약 진행'}</h2>
 <p className="contract-muted">{draft?'직원 정보와 본문을 확인한 후 서명을 요청하세요.':c.status==='COMPLETED'?'양측의 서명 기록이 포함된 최종 PDF를 내려받을 수 있습니다.':c.status==='EMPLOYEE_SIGNED'?'직원 서명이 완료되었습니다. 회사 서명 후 최종 PDF로 보관됩니다.':'계약 내용을 충분히 검토하고 본인 계정으로 서명해 주세요.'}</p>
 {canSign&&c.status==='EMPLOYEE_SIGNED'&&!c.company_signed_at&&<div className="contract-assurance"><strong>{seal?`${seal.company_name} · ${seal.representative_name}`:'직인 없이 회사 서명'}</strong><p>{seal?'현재 활성 직인을 완료 PDF에 삽입합니다.':'등록된 직인이 없습니다. 인증 계정의 동의와 서명 시각은 동일하게 기록됩니다.'}</p><Link className="text-link" href="/admin/contracts/seals">회사 직인 관리 →</Link></div>}
 {admin&&!terminal&&c.status!=='COMPLETED'&&!c.company_signed_at&&<ContractDueDate key={`${id}:due:${c.due_version}`} id={id} version={c.current_version} dueVersion={c.due_version} due={c.signing_due_date}/>}<div className="contract-action-stack">{admin&&can(principal,'EMPLOYMENT_CONTRACT_PRIVATE_ACCESS')&&c.status==='DRAFT'&&control('READY_TO_SEND','미리보기 확인 · 발송 준비')}{admin&&c.status==='READY_TO_SEND'&&control('SENT','직원 서명 요청')}{own&&['SENT','VIEWED'].includes(c.status)&&control('EMPLOYEE_SIGN','직원 서명',true)}{canSign&&c.status==='EMPLOYEE_SIGNED'&&(c.company_signed_at?control('FINALIZE','PDF 보관 재시도'):control('COMPANY_SIGN','CEO 회사 서명',true))}{privateAccess&&c.status==='COMPLETED'&&<a className="button primary contract-cta" href={`/api/contracts/${id}/pdf`}>완료 PDF 다운로드</a>}
 {own&&['SENT','VIEWED'].includes(c.status)&&control('DECLINED','서명 거절')}{admin&&['DRAFT','READY_TO_SEND','SENT','VIEWED'].includes(c.status)&&control('CANCELLED','계약 취소')}</div>
 <div className="contract-assurance"><strong>본인 계정으로 남기는 전자서명</strong><p>서명 시각과 인증 정보, 서명한 문서의 지문을 함께 기록합니다. 서명 후 계약본문을 수정할 수 없습니다.</p></div></SectionCard>
 <SectionCard className="contract-panel"><h2>서명 및 보관 기록</h2><dl className="contract-facts">{[['발송',c.sent_at],['최초 열람',c.first_viewed_at],['직원 서명',c.employee_signed_at],['회사 서명',c.company_signed_at],['보관 완료',c.completed_at]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{seoulTime(value)}</dd></div>)}</dl>{privateAccess&&<details className="contract-integrity"><summary>문서 무결성 확인</summary><p className="contract-hash">본문 SHA-256: {version?.body_sha256}</p>{c.pdf_sha256&&<p className="contract-hash">완료문서 SHA-256: {c.pdf_sha256}</p>}<p>인증 계정의 명시적 동의 기록입니다. 인증서 기반 전자서명이나 공인 시점확인 서비스는 아닙니다.</p></details>}</SectionCard></aside></div>
 <details className="surface contract-panel contract-audit"><summary>계약 이력 · Audit Trail</summary><ol>{events.map(e=><li key={e.id}><strong>{eventLabels[e.action]||e.action}</strong><span>{seoulTime(e.occurred_at)}</span>{e.action==='DUE_DATE_UPDATED'&&<span>{e.details?.previous_due_date||'미설정'} → {e.details?.due_date||'미설정'}</span>}<small>{e.actor_id||'문서 보관 서버'}</small></li>)}</ol></details></div>;
 }
 const rows=(await contractList(admin)).toReversed(),privateAdmin=admin&&can(principal,'EMPLOYMENT_CONTRACT_PRIVATE_ACCESS');
 const [templates,departments,people]=privateAdmin?await Promise.all([contractTemplates(),organizations(),readRows<{id:string;name:string;title:string;company_email:string;department_id:string}>('employee','id,name,title,company_email,department_id',{employment_status:'ACTIVE'})]):[[],[],[]];
 return <div className="contracts-workspace"><div className="contract-list-heading"><PageHeader title={<>{admin?'근로계약 관리':'내 계약'}</>} description={<>{admin?'작성부터 서명, 보관까지. 근로계약의 모든 단계를 한곳에서 관리합니다.':'나에게 요청된 계약과 서명 기록을 안전하게 확인하세요.'}</>}></PageHeader>{admin&&<div className="button-row"><Link href="/admin/contracts/seals" className="button">회사 직인 관리</Link>{privateAdmin&&<DisclosurePanel label="새 계약 작성" title="근로계약 작성"><ContractCreate people={people.map(p=>({...p,department:departments.find(d=>d.id===p.department_id)?.name||'미배정'}))} templates={templates.map(t=>({id:t.id,name:t.name,body:t.body}))}/><TemplateCreate/></DisclosurePanel>}</div>}</div>
 <ContractRegister admin={admin} today={seoulDate(new Date().toISOString())} rows={rows.map(c=>({id:c.id,name:c.employee_snapshot.name,email:c.employee_snapshot.email,status:c.status,version:c.current_version,createdAt:c.created_at,sentAt:c.sent_at,dueDate:c.signing_due_date,companySignedAt:c.company_signed_at}))}/>
</div>;
}
