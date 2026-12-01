/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, @/app/actions/weekend-work, @/components/ui/workspace, @/lib/leave/weekend, @/lib/leave/types.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: WeekendWorkspace의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {useActionState,useState} from 'react';
import {submitWeekendWork,decideWeekendWork} from '@/app/actions/weekend-work';
import {Modal,WorkToolbar,SearchInput} from '@/components/ui/workspace';
import {indicativeDays,type WeekendWork,weekendTime} from '@/lib/leave/weekend';
import {STATES} from '@/lib/leave/types';
/** Registration: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function Registration({today,projects}:{today:string;projects:{id:string;name:string}[]}){
 const [state,action,pending]=useActionState(submitWeekendWork,{}),[start,setStart]=useState('09:00'),[end,setEnd]=useState('18:00'),[pause,setPause]=useState(60);
 const mins=(s:string)=>{const [h,m]=s.split(':').map(Number);return h*60+m;},net=mins(end)-mins(start)-pause;
 return <form action={action} className="operations-form">{state.error&&<p role="alert">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}
 <label className="field">근무일<input name="day" type="date" required max={today}/></label><div className="form-grid"><label className="field">시작<input name="start" type="time" required value={start} onChange={e=>setStart(e.target.value)}/></label><label className="field">종료<input name="end" type="time" required value={end} onChange={e=>setEnd(e.target.value)}/></label><label className="field">휴게시간 (분)<input name="break" type="number" min={0} max={1439} required value={pause} onChange={e=>setPause(Number(e.target.value))}/></label></div>
 <label className="field">내 프로젝트 (선택)<select name="project"><option value="">프로젝트 없음</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="field">근무 내용<textarea name="reason" required maxLength={2000}/></label>
 <p className="muted">실근무 {Math.max(0,net)||0}분 · 참고 계산 {indicativeDays(net)}일. 4시간 0.5일 / 8시간 1일 기준이며 지급 확정이 아닙니다.</p><p className="muted">토·일요일 근무를 날짜당 한 건으로 등록합니다. 휴게시간을 제외하고 당일 전체 근무를 입력해 주세요.</p>
 <button className="button primary" disabled={pending||net<=0}>{pending?'등록 중…':'검토 요청'}</button></form>;
}
/** Decision: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
function Decision({row,review,allowed}:{row:WeekendWork;review:boolean;allowed:boolean}){const [state,action,pending]=useActionState(decideWeekendWork,{});return <form action={action}><input type="hidden" name="id" value={row.id}/><input type="hidden" name="version" value={row.version}/>{state.error&&<p role="alert">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}{row.status==='PENDING'&&(review?allowed?<div className="button-row"><button className="button primary" name="decision" value="APPROVED" disabled={pending}>근무 확인</button><button className="button" name="decision" value="REJECTED" disabled={pending}>거절</button></div>:<span className="muted">본인 검토 불가 · 팀장 근무 승인정책 확인 필요</span>:<button className="button" name="decision" value="CANCELLED" disabled={pending}>신청 취소</button>)}</form>;}
/** WeekendWorkspace: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export function WeekendWorkspace({rows,review,allowed,names,today,projects}:{rows:WeekendWork[];review:boolean;allowed:Record<string,boolean>;names:Record<string,string>;today:string;projects:{id:string;name:string}[]}){
 const [open,setOpen]=useState(false),[search,setSearch]=useState('');const filtered=rows.filter(r=>(names[r.employee_id]+' '+r.work_date+' '+r.reason).includes(search));
 return <><WorkToolbar actions={!review&&<button className="button primary" onClick={()=>setOpen(true)}>주말근무 등록</button>}><SearchInput label="주말근무 검색" value={search} onChange={e=>setSearch(e.target.value)} placeholder="직원, 날짜, 근무 내용 검색"/></WorkToolbar><div className="surface table-scroll"><table className="asset-table"><thead><tr><th>직원</th><th>근무일</th><th>시간 / 휴게</th><th>실근무</th><th>참고 일수</th><th>상태</th><th>근무 내용</th><th>처리</th></tr></thead><tbody>{filtered.map(r=><tr key={r.id}><td>{names[r.employee_id]||'본인'}</td><td>{r.work_date}</td><td>{weekendTime(r.start_minute)}–{weekendTime(r.end_minute)} / {r.break_minutes}분</td><td>{r.net_minutes}분</td><td>{r.indicative_days}일</td><td>{STATES[r.status]}</td><td>{r.reason}</td><td><Decision row={r} review={review} allowed={allowed[r.employee_id]??false}/></td></tr>)}</tbody></table>{!filtered.length&&<p className="empty-state">등록된 주말근무가 없습니다.</p>}</div><Modal open={open} onClose={()=>setOpen(false)} title="주말근무 등록"><Registration today={today} projects={projects}/></Modal></>;
}
