/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 공식 투입 근거에 따른 이월 대상 검토.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, next/navigation, @/components/ui/primitives, @/components/ui/workspace, @/lib/carryover/actions, @/lib/carryover/types.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: CarryoverWorkspace의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 공식 투입 근거에 따른 이월 대상 검토: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {PageHeader,Button,DataTable,StatusTag,SummaryStrip,SummaryCard,Alert} from '@/components/ui/primitives';
import {Modal,WorkToolbar,SearchInput} from '@/components/ui/workspace';
import {saveCarryover} from '@/lib/carryover/actions';
import {REVIEW_STATES,carryoverGuidance,type CarryoverCase,type CarryoverEvidence,type CarryoverReview} from '@/lib/carryover/types';
/** CarryoverWorkspace: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function CarryoverWorkspace({admin,cases,evidence,reviews,people,today}:{admin:boolean;cases:CarryoverCase[];evidence:CarryoverEvidence[];reviews:CarryoverReview[];people:{id:string;name:string;company_email:string}[];today:string}){
 const [search,setSearch]=useState(''),[year,setYear]=useState(today.slice(0,4)),[dialog,setDialog]=useState<'new'|CarryoverCase|null>(null),[editing,setEditing]=useState(false),[employee,setEmployee]=useState(''),[mode,setMode]=useState('MANUAL_RECONCILIATION'),[error,setError]=useState(''),[pending,start]=useTransition();const router=useRouter();
 const selected=typeof dialog==='object'&&dialog?cases.find(c=>c.id===dialog.id)||dialog:null;const name=(id:string)=>people.find(p=>p.id===id)?.name||'본인';const existing=selected||cases.find(c=>c.employee_id===employee&&c.year===Number(year));
 const shown=cases.filter(c=>String(c.year)===year&&name(c.employee_id).includes(search));
 const submit=(form:FormData)=>start(async()=>{setError('');const result=await saveCarryover(form);if(result.error)setError(result.error);else{setDialog(null);setEditing(false);router.refresh();}});
 const openNew=()=>{setDialog('new');setEditing(true);setEmployee('');setMode('MANUAL_RECONCILIATION');setError('');};
 return <><PageHeader title={admin?'프로젝트 휴가 이월 검토':'내 휴가 이월 검토'} description="11월 30일 투입 근거를 확인하고 연말 잔여 휴가 대조를 준비합니다." actions={admin&&<Button variant="primary" onClick={openNew}>후보 근거 등록</Button>}/><Alert>후보 확인은 이월 지급 확정이 아닙니다. 12월 31일 실제 잔여분 대조와 별도 원장 처리가 필요합니다. 이 화면은 휴가를 지급·차감·소멸시키지 않습니다.</Alert>
 <WorkToolbar>{admin&&<SearchInput label="이월 후보 검색" placeholder="직원 이름 검색" value={search} onChange={e=>setSearch(e.target.value)}/>}<label>기준 연도 <input aria-label="이월 기준 연도" type="number" min={1900} max={9998} value={year} onChange={e=>setYear(e.target.value)}/></label></WorkToolbar>
 {admin&&<SummaryStrip>{Object.entries(REVIEW_STATES).map(([state,label])=><SummaryCard key={state} label={label} value={shown.filter(c=>c.state===state).length}/>)}</SummaryStrip>}
 <DataTable head={['직원','기준일','사용 안내','상태','다음 단계']} label="프로젝트 이월 후보">{shown.map(c=><tr key={c.id}><td>{name(c.employee_id)}</td><td>{c.year}-11-30</td><td>{c.project_end||carryoverGuidance(c)}</td><td><StatusTag>{REVIEW_STATES[c.state]}</StatusTag></td><td>{admin?<Button size="small" onClick={()=>{setDialog(c);setEditing(false);setError('');}}>검토</Button>:carryoverGuidance(c)}</td></tr>)}{!shown.length&&<tr><td colSpan={5}>등록된 이월 검토 내역이 없습니다. 과거 투입 여부는 현재 프로젝트 상태만으로 추정하지 않습니다.</td></tr>}</DataTable>
 {admin&&<Modal open={dialog!==null} onClose={()=>{if(!pending)setDialog(null);}} title={editing?'이월 후보 근거 등록':'이월 후보 검토'}>
 {editing?<form action={submit} className="carryover-form"><input type="hidden" name="action" value="capture"/><input type="hidden" name="version" value={existing?.version||0}/><input type="hidden" name="year" value={selected?.year||year}/>{selected?<><input type="hidden" name="employee" value={selected.employee_id}/><p>{name(selected.employee_id)} · {selected.year}-11-30 기준</p></>:<label>직원<select name="employee" required value={employee} onChange={e=>setEmployee(e.target.value)}><option value="">직원 선택</option>{people.map(p=><option value={p.id} key={p.id}>{p.name} · {p.company_email}</option>)}</select></label>}
 <label>근거 방식<select name="mode" value={mode} onChange={e=>setMode(e.target.value)}><option value="MANUAL_RECONCILIATION">날짜가 확인된 원본 대조</option><option value="NOV30_SNAPSHOT">11월 30일 당일 투입 snapshot</option></select></label>
 {mode==='MANUAL_RECONCILIATION'?<><label>원본 출처 / 대조 근거<textarea name="source" required minLength={5} maxLength={1000} placeholder="예: 기준일이 기록된 투입대장 문서명·행 번호. 민감정보나 접근 토큰은 입력하지 마세요."/></label><label>근거로 확인한 프로젝트 종료일<input name="end" type="date" required min={`${selected?.year||year}-11-30`}/></label><label><input type="checkbox" name="verified" required/>해당 직원이 기준일에 유료 외부 프로젝트에 실제 투입되었음을 날짜가 확인된 원본으로 대조했습니다.</label></>:<Alert>11월 30일 당일에만 현재 ACTIVE 프로젝트와 실제 투입 기간이 겹치는 기록을 고정합니다. 과거 기준일은 원본 대조를 이용하세요.</Alert>}
 <p>새 근거를 등록하면 이전 근거를 보존하고 검토 상태로 되돌립니다.</p><Button variant="primary" loading={pending}>근거 저장</Button></form>:selected&&<><p>{name(selected.employee_id)} · {selected.year}-11-30 기준 · {REVIEW_STATES[selected.state]}</p><Alert>{carryoverGuidance(selected)} 고정 일수 상한이나 30·60일 만료는 적용하지 않습니다.</Alert><h3>근거 이력</h3>{evidence.filter(e=>e.case_id===selected.id).toSorted((a,b)=>b.version-a.version).map(e=><section key={e.id} className="carryover-evidence"><strong>버전 {e.version} · {e.mode==='NOV30_SNAPSHOT'?'당일 투입 snapshot':'원본 대조'}</strong><p>기준일 {e.snapshot.as_of}</p>{e.snapshot.source_reference&&<p>{e.snapshot.source_reference}</p>}{e.snapshot.assignments?.map(a=><p key={a.assignment_id}>{a.customer_name} · {a.project_name} · 투입 {a.assignment_start} ~ {a.assignment_end} · 프로젝트 종료 {a.project_end}</p>)}</section>)}
 <Button onClick={()=>{setEditing(true);setMode('MANUAL_RECONCILIATION');}}>근거 추가 / 정정</Button><form action={submit} className="carryover-form"><input type="hidden" name="action" value="review"/><input type="hidden" name="id" value={selected.id}/><input type="hidden" name="version" value={selected.version}/><label>검토 결과<select name="state" defaultValue={selected.state}>{Object.entries(REVIEW_STATES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>검토 메모<textarea name="note" maxLength={1000} required/></label><Button variant="primary" loading={pending}>검토 저장</Button></form><h3>검토 이력</h3>{reviews.filter(r=>r.case_id===selected.id).toSorted((a,b)=>b.version-a.version).map(r=><p key={r.id}>{REVIEW_STATES[r.state]} · {r.note}</p>)}<p>실제 연말 잔액: 이 화면에서 계산·확정하지 않습니다.</p></>}
 {error&&<Alert tone="error">{error}</Alert>}</Modal>}</>;
}
