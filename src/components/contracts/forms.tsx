/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/components/ui/primitives, react, next/link, next/navigation, @/lib/contracts/actions.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ContractControl, ContractRevision, ContractPerson, ContractCreate, TemplateCreate, ContractViewed, ContractDueDate의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import { Button } from '@/components/ui/primitives';
import { useActionState,useState,useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { contractAction,createContracts,saveTemplate,type ContractResult } from '@/lib/contracts/actions';
const initial:ContractResult={};
/** Result: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function Result({state}:{state:ContractResult}){return <>{state.error&&<p role="alert" className="error-notice">{state.error}</p>}{state.success&&<p role="status" className="success-notice">{state.success}</p>}{state.id&&<Link className="text-link" href={`/admin/contracts/${state.id}`}>작성한 계약 미리보기</Link>}</>;}
/** ContractControl: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function ContractControl({id,version,hash,action,label,sign=false}:{id:string;version:number;hash?:string;action:string;label:string;sign?:boolean}){
 const [state,submit,pending]=useActionState(contractAction,initial),[consent,setConsent]=useState(false);
 return <form action={submit} className={`contract-control ${sign?'contract-sign-control':''}`} aria-busy={pending}><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={version}/><input type="hidden" name="hash" value={hash||''}/><input type="hidden" name="action" value={action}/>{['DECLINED','CANCELLED'].includes(action)&&<label>{action==='DECLINED'?'거절':'취소'} 사유 (선택)<textarea name="reason" maxLength={2000} placeholder="직원 본인과 민감정보 열람 권한자만 볼 수 있습니다."/></label>}{sign&&<label className="contract-consent"><input type="checkbox" name="consent" required checked={consent} onChange={e=>setConsent(e.target.checked)} disabled={pending}/>현재 버전의 계약본문을 확인했으며, 본인 계정으로 전자서명하는 데 동의합니다.</label>}<Button variant={action==='DECLINED'||action==='CANCELLED'?'danger':'primary'} className={action==='DECLINED'||action==='CANCELLED'?'':'contract-cta'} loading={pending} disabled={sign&&!consent}>{pending?'처리 중…':label}</Button><Result state={state}/></form>;
}
/** ContractRevision: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function ContractRevision({id,version,body}:{id:string;version:number;body:string}){const [state,submit,pending]=useActionState(contractAction,initial);return <details className="surface contract-panel"><summary>본문 수정 · 새 버전 작성</summary><form action={submit}><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={version}/><input type="hidden" name="action" value="REVISE"/><label>계약본문<textarea aria-label="계약본문" name="body" defaultValue={body} required maxLength={30000} rows={12}/></label><Button loading={pending}>새 버전 저장</Button><Result state={state}/></form></details>;}
export interface ContractPerson {id:string;name:string;department:string;title:string;company_email:string}
/** ContractCreate: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function ContractCreate({people,templates}:{people:ContractPerson[];templates:{id:string;name:string;body:string}[]}){
 const [state,submit,pending]=useActionState(createContracts,initial),[search,setSearch]=useState(''),[selected,setSelected]=useState<string[]>([]),[body,setBody]=useState(''),[template,setTemplate]=useState('');
 const filtered=people.filter(p=>[p.name,p.department,p.title,p.company_email].join(' ').toLowerCase().includes(search.toLowerCase()));
 return <form action={submit} className="surface contract-panel"><h2>개별 / 일괄 계약 생성</h2><p>작성 후 각 계약에서 직원 정보와 본문을 미리보기하고 발송 준비를 확정합니다.</p><label>근로계약 양식<select aria-label="근로계약 양식" name="template_id" value={template} onChange={e=>{setTemplate(e.target.value);setBody(templates.find(t=>t.id===e.target.value)?.body||'');}}><option value="">직접 작성</option>{templates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><label>직원 검색<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="이름 / 부서 / 직책 / 회사 이메일"/></label><p>선택 {selected.length}명 · 최대 100명</p>{selected.map(id=><input key={id} type="hidden" name="employee_id" value={id}/>)}<div className="contract-people">{filtered.map(p=><label key={p.id}><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>setSelected(e.target.checked?[...selected,p.id]:selected.filter(id=>id!==p.id))}/><span><strong>{p.name}</strong> · {p.department} · {p.title}<small>{p.company_email}</small></span></label>)}</div><label>근로계약 본문<textarea name="body" value={body} onChange={e=>setBody(e.target.value)} rows={14} maxLength={30000} required placeholder="승인된 근로계약 조항을 입력하세요. 선택한 직원의 인적사항은 별도로 고정됩니다."/></label><Button variant="primary"  disabled={pending||!selected.length||selected.length>100}>{pending?'생성 중…':'계약 초안 생성'}</Button><Result state={state}/></form>;
}
/** TemplateCreate: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function TemplateCreate(){const [state,submit,pending]=useActionState(saveTemplate,initial);return <details className="surface contract-panel"><summary>근로계약 양식 관리</summary><p>기존 양식은 보존됩니다. 변경 시 새 이름 또는 버전으로 등록하세요.</p><form action={submit}><label>양식 이름<input name="name" required maxLength={120}/></label><label>양식 본문<textarea name="body" required maxLength={30000} rows={12}/></label><Button loading={pending}>양식 저장</Button><Result state={state}/></form></details>;}

// Mark real mounted views, not prefetched RSC links, using the server's timestamp.
/** ContractViewed: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function ContractViewed({id,version}:{id:string;version:number}){const router=useRouter();useEffect(()=>{const form=new FormData();form.set('id',id);form.set('version',String(version));form.set('action','VIEWED');void contractAction({},form).then(result=>{if(result.success)router.refresh();});},[id,version,router]);return null;}

/** ContractDueDate: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function ContractDueDate({id,version,dueVersion,due}:{id:string;version:number;dueVersion:number;due:string|null}){const [state,submit,pending]=useActionState(contractAction,initial);return <form action={submit} className="contract-control"><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={version}/><input type="hidden" name="due_version" value={dueVersion}/><input type="hidden" name="action" value="DUE_DATE"/><label>서명 기한 (선택)<input type="date" name="due_date" defaultValue={due||''} min="1900-01-01" max="9999-12-31"/></label><p className="muted">서울 날짜 기준 안내입니다. 기한이 지나도 서명할 수 있으며 계약은 자동 만료되지 않습니다. 비워서 저장하면 기한을 해제합니다.</p><Button loading={pending}>서명 기한 저장</Button><Result state={state}/></form>;}
