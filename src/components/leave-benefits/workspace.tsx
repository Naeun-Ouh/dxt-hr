/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, next/navigation, @/lib/leave-benefits/actions, @/lib/leave-benefits/types.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: BenefitWorkspace의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {previewBenefit,applyBenefit,reverseBenefit,cancelApprovedWork} from '@/lib/leave-benefits/actions';
import type {BenefitCandidate,BenefitHistory,BenefitResult,ApprovedWork} from '@/lib/leave-benefits/types';
/** Feedback: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function Feedback({result}:{result:BenefitResult}){return <>{result.error&&<p role="alert" className="form-error">{result.error}</p>}{result.success&&<p role="status" className="success-banner">{result.success}</p>}</>;}
/** Reversal: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function Reversal({row}:{row:BenefitHistory}){
 const [reason,setReason]=useState(''),[result,setResult]=useState<BenefitResult>({}),[pending,startTransition]=useTransition(),router=useRouter();
 if(row.reversed)return <span className="muted">정정 완료 · 원본 보존</span>;
 return <details><summary>반영 정정</summary><p className="muted">미사용 재원만 정정합니다. 사용·재이월 여부를 서버에서 다시 확인하며 원본 이력은 남습니다.</p><form onSubmit={event=>{event.preventDefault();if(row.version===null)return;startTransition(async()=>{try{const response=await reverseBenefit(row.id,row.version!,reason);setResult(response);if(response.success)router.refresh();}catch{setResult({error:'처리하지 못했습니다. 권한과 연결 상태를 확인해 주세요.'});}});}}><label className="field">정정 근거<textarea required minLength={5} maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)} disabled={pending}/></label><Feedback result={result}/><button className="button" disabled={pending||row.version===null||reason.trim().length<5}>미사용 반영 정정</button></form></details>;
}
/** WorkCancellation: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function WorkCancellation({row}:{row:ApprovedWork}){const [reason,setReason]=useState(''),[result,setResult]=useState<BenefitResult>({}),[pending,startTransition]=useTransition(),router=useRouter();return <details><summary>승인 취소</summary><p>타인의 승인만 취소할 수 있습니다. 연결된 대휴가 미사용이면 함께 정정하고, 이미 사용한 경우에는 차단됩니다. 정정 근무는 새로 등록해 주세요.</p><form onSubmit={e=>{e.preventDefault();startTransition(async()=>{try{const response=await cancelApprovedWork(row.id,row.version,row.accountVersion,reason);setResult(response);if(response.success)router.refresh();}catch{setResult({error:'처리하지 못했습니다. 권한과 연결 상태를 확인해 주세요.'});}});}}><label className="field">승인 취소 근거<textarea value={reason} disabled={pending} required minLength={5} maxLength={1000} onChange={e=>setReason(e.target.value)}/></label><Feedback result={result}/><button className="button danger" disabled={pending||reason.trim().length<5}>근무 승인 취소 확인</button></form></details>;}
/** BenefitWorkspace: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function BenefitWorkspace({candidates,history,approvedWork}:{candidates:BenefitCandidate[];history:BenefitHistory[];approvedWork:ApprovedWork[]}){
 const [selected,setSelected]=useState(''),[result,setResult]=useState<BenefitResult>({}),[preview,setPreview]=useState<BenefitResult>({}),[reason,setReason]=useState(''),[reconciled,setReconciled]=useState(false),[policy,setPolicy]=useState(false),[pending,startTransition]=useTransition(),router=useRouter();
 const candidate=candidates.find(c=>c.key===selected),plan=preview.plan;
 function reset(){setPreview({});setResult({});setReconciled(false);setPolicy(false);setReason('');}
 return <><section className="surface leave-form" aria-label="대휴 이월 반영 검토"><h2>확정 근거 검토</h2><label className="field">반영할 근거<select value={selected} disabled={pending} onChange={e=>{setSelected(e.target.value);reset();}}><option value="">선택해 주세요</option>{candidates.map(c=><option key={c.key} value={c.key}>{c.employee} · {c.label}</option>)}</select></label>{!candidates.length&&<p className="empty-state">새로 반영할 승인 근무 또는 확정 이월 근거가 없습니다.</p>}<button type="button" className="button" disabled={!candidate||pending} onClick={()=>{if(!candidate)return;reset();startTransition(async()=>{try{const response=await previewBenefit(candidate.kind,candidate.reference,candidate.source);setPreview(response);setResult(response);}catch{setResult({error:'미리보기를 불러오지 못했습니다. 권한과 연결 상태를 확인해 주세요.'});}});}}>반영 미리보기</button><Feedback result={result}/>
 {plan&&<form onSubmit={event=>{event.preventDefault();if(!preview.operationId||!reconciled||!policy)return;startTransition(async()=>{try{const response=await applyBenefit(preview.operationId!,plan,reason,reconciled&&policy);setResult(response);if(response.success){setPreview({});setReconciled(false);setPolicy(false);setReason('');setSelected('');router.refresh();}else{setPreview({});setReconciled(false);setPolicy(false);}}catch{setResult({error:'반영 결과를 확인하지 못했습니다. 처리 이력을 확인하고 다시 시도해 주세요.'});}});}}><h3>반영 계획</h3><dl><dt>직원</dt><dd>{candidate?.employee}</dd><dt>구분</dt><dd>{plan.kind==='WEEKEND'?'주말근무 회사 복지 대휴':'연말 잔여분 이월'}</dd><dt>반영 일수</dt><dd>{plan.days}일</dd><dt>사용 기간</dt><dd>{plan.valid_from} – {plan.valid_until}</dd><dt>검토 기준일</dt><dd>{plan.as_of}</dd>{plan.kind==='CARRYOVER'&&<><dt>원래 잔액</dt><dd>{String(plan.details.from_balance)}일 · 반영 시 원래 재원에서 같은 일수를 옮깁니다.</dd></>}</dl><p className="muted">미리보기는 원장을 변경하지 않습니다. 반영 직전에 근거·현재 잔액·버전을 다시 대조하며 변경된 계획은 거절됩니다.</p><label className="field"><span><input type="checkbox" checked={reconciled} disabled={pending} onChange={e=>setReconciled(e.target.checked)}/> 원본 근무·연말 내역과 기지급 재원을 대조했습니다.</span></label><label className="field"><span><input type="checkbox" checked={policy} disabled={pending} onChange={e=>setPolicy(e.target.checked)}/> 회사 복지 재원이며 임금·수당 대체가 아님을 확인했습니다.</span></label><label className="field">대조 근거 · 반영 사유<textarea required minLength={5} maxLength={1000} disabled={pending} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="button primary" disabled={pending||!reconciled||!policy||reason.trim().length<5}>{pending?'처리 중…':'확인한 계획 반영'}</button></form>}</section>
 <section className="surface table-scroll"><h2>승인된 주말근무</h2><table className="asset-table"><thead><tr><th>직원</th><th>근무일</th><th>참고 일수</th><th>승인 정정</th></tr></thead><tbody>{approvedWork.map(row=><tr key={row.id}><td>{row.employee}</td><td>{row.work_date}</td><td>{row.indicative_days}일</td><td><WorkCancellation row={row}/></td></tr>)}</tbody></table>{!approvedWork.length&&<p className="empty-state">승인된 근무가 없습니다.</p>}</section>
 <section className="surface table-scroll"><h2>반영 · 정정 이력</h2><table className="asset-table"><thead><tr><th>직원</th><th>구분</th><th>일수</th><th>사용기간</th><th>처리 시각</th><th>근거</th><th>정정</th></tr></thead><tbody>{history.map(row=><tr key={row.id}><td>{row.employee}</td><td>{row.kind==='WEEKEND'?'회사 복지 대휴':'이월'}</td><td>{row.days}일</td><td>{row.plan.valid_from} – {row.plan.valid_until}</td><td>{new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'short',timeStyle:'short'}).format(new Date(row.occurred_at))}</td><td>{row.reason}</td><td><Reversal row={row}/></td></tr>)}</tbody></table>{!history.length&&<p className="empty-state">반영 이력이 없습니다.</p>}</section></>;
}
