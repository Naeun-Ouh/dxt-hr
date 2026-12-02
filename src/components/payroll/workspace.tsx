/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, next/navigation, @/components/ui/primitives, @/components/ui/workspace, @/lib/payroll/actions, @/lib/payroll/types.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: PayrollWorkspace의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
/** 급여·상여·연봉 변경을 한 목록에서 검토한다. 정정은 새 버전이며, 원본 기록을 삭제하지 않는다. */
import {MoneyInput} from '@/components/ui/money-input';
import {formatMoney} from '@/lib/money';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {PageHeader,Button,DataTable,SummaryStrip,SummaryCard,Alert} from '@/components/ui/primitives';
import {Modal,WorkToolbar,SearchInput} from '@/components/ui/workspace';
import {savePayroll} from '@/lib/payroll/actions';
import {payrollKinds,type PayrollView} from '@/lib/payroll/types';
import {currentPayroll,payrollSummary} from '@/lib/payroll/validation';
/** PayrollWorkspace: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function PayrollWorkspace({rows,people,period,manage,assignments=[]}:{rows:PayrollView[];people:{id:string;name:string}[];period:string;manage:boolean;assignments?:{id:string;employee_id:string;project_name:string;start_date:string;end_date:string;role:string;status:string}[]}){
 const [dialog,setDialog]=useState<PayrollView|'new'|null>(null),[request,setRequest]=useState(''),[error,setError]=useState(''),[search,setSearch]=useState(''),[history,setHistory]=useState(false),[pending,start]=useTransition();const router=useRouter();
 const summary=payrollSummary(rows),current=currentPayroll(rows),money=formatMoney;const old=dialog&&dialog!=='new'?dialog:null;
 const open=(r:PayrollView|'new')=>{setDialog(r);setRequest(crypto.randomUUID());setError('');};
 const submit=(f:FormData)=>start(async()=>{const r=await savePayroll(f);if(r.error)setError(r.error);else{setDialog(null);router.refresh();}});
 return <><PageHeader title="급여·상여 기록" description="확인한 원본의 기록·정정용입니다. 세금 계산이나 지급을 실행하지 않습니다." actions={manage&&<Button variant="primary" onClick={()=>open('new')}>기록 추가</Button>}/>
 <SummaryStrip><SummaryCard label="확정 총액 (포함 상여 중복 제외)" value={money(summary.gross)} unit="원"/><SummaryCard label="확인된 실지급액" value={money(summary.paid)} unit="원"/><SummaryCard label="검토 대기 / 실지급 미확인" value={`${summary.unconfirmed} / ${summary.missingPaid}`}/></SummaryStrip>
 <Alert>연봉 변경은 월 급여에 합산하지 않습니다. 상여가 월 급여 총액에 이미 포함됐다면 해당 급여 기록을 연결하세요. 미확정 값은 0원으로 해석하지 않습니다.</Alert>
 <WorkToolbar><label>귀속월 <input aria-label="귀속월" type="month" value={period} onChange={e=>{if(e.target.value)router.push(`/admin/payroll?period=${e.target.value}`);}}/></label><SearchInput label="급여 검색" value={search} onChange={e=>setSearch(e.target.value)} placeholder="직원 / 원본 식별번호"/><label><input type="checkbox" checked={history} onChange={e=>setHistory(e.target.checked)}/>정정 전 이력 포함</label><a className="button" href={`/api/payroll/export?period=${period}`}>Excel Export</a></WorkToolbar>
 <DataTable head={['직원','구분','원본 식별번호','기본급 / Hardship / 포함 상여','총액','실지급액 / 지급일','상태','근거 / 적용일','작업']} label="급여 기록">{(history?rows:current).filter(r=>`${people.find(p=>p.id===r.employee_id)?.name} ${r.source_reference}`.includes(search)).map(r=><tr key={r.id}><td>{people.find(p=>p.id===r.employee_id)?.name||'직원'}</td><td>{payrollKinds[r.kind]}{r.included_in&&' (급여 포함)'}</td><td>{r.source_reference}</td><td>{money(r.values.base)} / {money(r.values.hardship)} / {money(r.values.bonus)}</td><td>{money(r.values.gross)}</td><td>{money(r.values.paid)} / {r.values.paidDate||'미확인'}</td><td>{r.status==='VERIFIED'?'확정':r.status==='VOID'?'무효':'검토 대기'}{!current.includes(r)&&' · 이전 버전'}</td><td>{r.values.reason}<br/>{r.values.reference}<br/>{r.values.effectiveDate}</td><td>{manage&&current.includes(r)&&<Button size="small" onClick={()=>open(r)}>정정</Button>}</td></tr>)}</DataTable>
 <details className="surface"><summary>귀속월 공식 프로젝트 투입 참고</summary><p>직원·귀속월과 겹치는 공식 투입입니다. 지급 사유·Hardship 여부를 자동 확정하지 않습니다. 미등록은 투입 사실 없음으로 단정하지 않습니다.</p><DataTable head={['직원','공식 프로젝트','투입기간','역할','상태']}>{assignments.filter(a=>`${people.find(p=>p.id===a.employee_id)?.name} ${a.project_name}`.includes(search)).map(a=><tr key={a.id}><td>{people.find(p=>p.id===a.employee_id)?.name}</td><td>{a.project_name}</td><td>{a.start_date} ~ {a.end_date}</td><td>{a.role}</td><td>{a.status}</td></tr>)}</DataTable></details>
 <Modal open={!!dialog} onClose={()=>{if(!pending)setDialog(null);}} title={old?'근거를 남기고 정정':'급여 기록 추가'}>{dialog&&<form action={submit} className="certificate-form" key={request}>
 <input type="hidden" name="id" value={request}/><input type="hidden" name="previous" value={old?.id||''}/><input type="hidden" name="period" value={period}/>
 <label>직원<select name="employee" required defaultValue={old?.employee_id||''} disabled={!!old}><option value="">선택</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>{old&&<input type="hidden" name="employee" value={old.employee_id}/>}
 <label>구분<select name="kind" defaultValue={old?.kind||'PAYROLL'} disabled={!!old}>{Object.entries(payrollKinds).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>{old&&<input type="hidden" name="kind" value={old.kind}/>}
 <label>원본 식별번호<input name="source" required maxLength={100} defaultValue={old?.source_reference} readOnly={!!old} placeholder="예: 2026-12-A (개인정보 제외)"/></label>
 <label>검토 상태<select name="status" defaultValue="REVIEW"><option value="REVIEW">검토 대기</option><option value="VERIFIED">원본 확인 완료</option>{old&&<option value="VOID">무효 (기존 이력 보존)</option>}</select></label>
 {([['base','기본급'],['hardship','Hardship'],['bonus','총액에 포함된 상여']] as const).map(([key,label])=><label key={key}>{label} (원, 미확정은 빈칸)<MoneyInput name={key} defaultValue={old?.values[key]??''}/></label>)}<label>총액 (원, 미확정은 빈칸)<MoneyInput name="gross" defaultValue={old?.values.gross??''}/></label><label>실지급액 (원, 확인한 경우만)<MoneyInput name="paid" defaultValue={old?.values.paid??''}/></label><label>실제 지급일<input name="paidDate" type="date" defaultValue={old?.values.paidDate||''}/></label><label>연봉 변경 적용일<input name="effectiveDate" type="date" defaultValue={old?.values.effectiveDate||''}/></label>
 <label>상여·성과급이 포함된 월 급여<select name="included" defaultValue={old?.included_in||''}><option value="">별도 금액 / 해당 없음</option>{current.filter(r=>r.kind==='PAYROLL'&&r.status!=='VOID').map(r=><option key={r.id} value={r.id}>{people.find(p=>p.id===r.employee_id)?.name} · {r.source_reference}</option>)}</select></label>
 <label>근거 / 정정 사유<textarea name="reason" required maxLength={1000} defaultValue={old?.values.reason}/></label><label>확인한 원본 근거<input name="reference" maxLength={500} defaultValue={old?.values.reference} placeholder="문서명 / 행 등 (비밀 키 제외)"/></label>
 {error&&<Alert tone="error">{error}</Alert>}<Button variant="primary" loading={pending}>기록 저장</Button></form>}</Modal></>;
}
