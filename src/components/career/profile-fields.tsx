/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 직원 직접 입력 반복 양식. 기존 PPTX의 학교/전공, 회사/기간, 자격/발급기관 구조만 참고한다.
 * 입력·출력: 부모의 배열과 변경 콜백. 개인정보 원본을 가져오지 않으며 저장은 서버/DB에서 재검증한다.
 * 정책·영향: 빈 행은 저장 오류로 안내하고 월 날짜를 일 단위 사실로 추정하지 않는다. */
'use client';
import {useState} from 'react';
import {Button} from '@/components/ui/primitives';
import type {ProfileEntry} from '@/lib/career/validation';
const labels={education:['학력','학교명','전공','입학월','졸업월'],prior_employment:['이전 회사','회사명','직위 / 업무','시작월','종료월'],certificates:['자격증','자격명','발급기관','취득월','만료월']} as const;
/** ProfileRows: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function ProfileRows({kind,rows,onChange}:{kind:keyof typeof labels;rows:ProfileEntry[];onChange:(rows:ProfileEntry[])=>void}){
 const [title,name,detail,start,end]=labels[kind];
 const change=(i:number,k:keyof ProfileEntry,v:string)=>onChange(rows.map((r,n)=>n===i?{...r,[k]:v}:r));
 return <section><div className="heading-row"><h3>{title}</h3><Button type="button" disabled={rows.length>=50} onClick={()=>onChange([...rows,{name:''}])}>+ {title} 추가</Button></div>{rows.map((r,i)=><div className="field-grid" key={i} style={{marginBlock:12}}><label className="field">{name}<input aria-label={`${title} ${i+1} ${name}`} maxLength={500} value={r.name} onChange={e=>change(i,'name',e.target.value)}/></label><label className="field">{detail}<input aria-label={`${title} ${i+1} ${detail}`} maxLength={500} value={r.detail||''} onChange={e=>change(i,'detail',e.target.value)}/></label>{([['start',start],['end',end]] as const).map(([k,label])=><label className="field" key={k}>{label}<input type="month" aria-label={`${title} ${i+1} ${label}`} min="1900-01" value={r[k]||''} onChange={e=>change(i,k,e.target.value)}/></label>)}{kind==='education'&&<label className="field">학력 상태<select aria-label={`학력 ${i+1} 상태`} value={r.level||''} onChange={e=>change(i,'level',e.target.value)}><option value="">미입력</option>{['재학','졸업','수료','중퇴'].map(v=><option key={v}>{v}</option>)}</select></label>}<Button type="button" onClick={()=>onChange(rows.filter((_,n)=>n!==i))}>{title} {i+1} 삭제</Button></div>)}</section>;
}
/** 저장할 태그를 즉시 배열로 반영. 입력 중 문자열은 별도이며 Enter/추가로 확정한다. */
/** CareerTags: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function CareerTags({label,values,onChange}:{label:string;values:string[];onChange:(v:string[])=>void}){
 const [draft,setDraft]=useState('');const add=()=>{const next=[...new Set([...values,...draft.split(/[,\n]/).map(v=>v.trim()).filter(Boolean)])];if(next.length>50||next.some(v=>v.length>100))return;onChange(next);setDraft('');};
 return <div className="field"><label>{label}<input aria-label={label} value={draft} maxLength={500} placeholder="입력 후 Enter 또는 추가" onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();add();}}}/></label><div className="button-row"><Button type="button" onClick={add} disabled={!draft.trim()}>{label} 추가</Button>{values.map(v=><Button key={v} type="button" size="small" aria-label={`${label} ${v} 삭제`} onClick={()=>onChange(values.filter(s=>s!==v))}>{v} ×</Button>)}</div></div>;
}
