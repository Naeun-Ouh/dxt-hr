import {formatMoney} from '@/lib/money';
/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./legacy-project-mapping, next/link, ./legacy-review.module.css, @/components/ui/primitives, @/lib/expenses/types.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: LegacyExpenseReview의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { LegacyProjectMapping } from './legacy-project-mapping';
import Link from 'next/link';
import styles from './legacy-review.module.css';
import { StatusTag } from '@/components/ui/primitives';
import { PURPOSES, type Claim, type Item } from '@/lib/expenses/types';

const vehicleLabels:Record<string,string>={origin:'출발지',destination:'도착지',project:'프로젝트',project_or_trip_name:'프로젝트 / 출장',one_way_amount:'편도 금액',trip_count:'횟수',original_amount:'원본 금액',calculated_total:'재산출 금액',recalculated:'재산출 금액',source_file:'원본 파일',source_sheet:'원본 시트',source_row:'원본 행',kind:'구분',oneWayAmount:'편도 금액',tripCount:'횟수',originalAmount:'원본 금액',recalculatedAmount:'재산출 금액',sourceFile:'원본 파일',sourceSheet:'원본 시트',sourceRow:'원본 행',reviewReasons:'검토 사유',projectName:'프로젝트',employeeName:'원본 직원',month:'귀속월',period:'원본 기간'};
/** LegacyExpenseReview: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function LegacyExpenseReview({claim,items,admin=false,history=[],mapping}:{claim:Claim;items:Item[];admin?:boolean;history?:{usage_month:string;status:string}[];mapping?:{projects:{id:string;name:string}[];events:{item_id:string;project_id:string;previous_project_id:string|null;recorded_at:string;reason:string}[]}}){
 const month=claim.usage_month.slice(0,7),base=admin?'/admin/expenses':'/expenses';
 return <>
  <div className="page-heading heading-row"><div><h1>{month} 과거 경비</h1><p><StatusTag status="LEGACY">과거 이관 · 검토 필요</StatusTag> 원본 청구 내역이며 제출·승인·지급 완료를 의미하지 않습니다.</p></div><a className="button" href={`/api/expenses/export?claim=${claim.id}&source=LEGACY_IMPORT${admin?'&admin=1':''}`}>과거 이관 검토 Excel</a></div>
  <form className="surface expense-filters" action={base}><label>사용월<input type="month" name="month" defaultValue={month}/></label><button className="button">조회</button><Link href={base}>현재 월</Link></form>
  {history.length>0&&<nav className="button-row" aria-label="경비 월별 이력">{[...history].sort((a,b)=>b.usage_month.localeCompare(a.usage_month)).map(c=><Link key={c.usage_month} href={`${base}?month=${c.usage_month.slice(0,7)}`} aria-current={c.usage_month.slice(0,7)===month?'page':undefined}>{c.usage_month.slice(0,7)}{c.status==='LEGACY'?' · 과거 이관':''}</Link>)}</nav>}
  <div className="expense-info"><strong>읽기 전용 · 증빙 미확인 · 지급 미확인</strong><p>날짜가 월 단위인 기록은 실제 사용일을 생성하지 않습니다. 차량 경로는 청구액의 산출 근거이며 합계에 다시 더하지 않습니다. 원본 금액을 보존하며 금액이 확인된 기록만 반영합니다.</p></div>
  <section className={`surface table-scroll ${styles.review}`}><table className="project-table"><caption>이관 거래 {items.length}건 · 반영 금액 합계 ₩{formatMoney(items.reduce((s,i)=>s+i.amount,0))} (지급액 미확인)</caption><thead><tr>{['사용일 / 정밀도','유형','사용처 / 내역','원본 금액','반영 금액','원본 계정','증빙 / 지급','상세'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{items.map(i=>{const s=i.legacy_source;return <tr key={i.id}><td>{s?.date_precision==='DAY'&&i.usage_date?i.usage_date:s?.date_precision==='MONTH'?`${s.original_date||month} · 월 단위`:'사용일 미확인'}</td><td>{PURPOSES[i.expense_type]}</td><td><strong>{i.merchant}</strong><p>{i.description}</p></td><td>{s?formatMoney(s.original_amount):'미확인'}</td><td>₩{formatMoney(i.amount)}{i.amount===0&&<p>0원 근거 · 지급 집계 제외</p>}</td><td>{s?.original_account||'미확인'}</td><td>증빙 미확인<br/>지급 미확인</td><td><details><summary>원본 및 검토 내역</summary><p>원본 사용일: {s?.original_date||'미확인'} · 결제수단: 미확인</p><p>원본 증빙 표기: {s?.original_evidence||'미확인'} · 원본 결제수단 표기: {s?.original_payment_method||'미확인'}</p><p>출처: {s?.source_file||'미확인'} · {s?.source_sheet||'—'} · {s?.source_row??'—'}행</p><p>원 단위 처리: {s?.rounding_policy||'EXACT'} · 프로젝트 연결: {i.project_id?'연결됨':'미연결 · 추후 검토'}</p>{mapping&&<><LegacyProjectMapping itemId={i.id} current={i.project_id} projects={mapping.projects}/><ul>{mapping.events.filter(e=>e.item_id===i.id).map((e,n)=><li key={n}>{new Date(e.recorded_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} · {mapping.projects.find(p=>p.id===e.project_id)?.name||'기존 프로젝트'} · {e.reason}</li>)}</ul></>}<p>원본 키: {s?.source_key||'미확인'}</p><p>이관 배치: {s?.batch_id||'미확인'}</p><p>프로젝트 / 출장: {i.trip_context||'미확인'}</p>{i.notes&&<p>{i.notes}</p>}<p>검토 필요: {s?.reasons?.join(' · ')||'원본 및 증빙 확인 필요'}</p>{s?.vehicles?.length? <div><strong>차량 산출 근거 · 청구액에 중복 합산하지 않음</strong>{s.vehicles.map((v,n)=><dl key={n}>{Object.entries(v).map(([key,value])=><div key={key}><dt>{vehicleLabels[key]||key}</dt><dd>{value==null?'미확인':typeof value==='object'?JSON.stringify(value):/amount|total|recalculated/.test(key)?formatMoney(String(value)):String(value)}</dd></div>)}</dl>)}</div>:null}</details></td></tr>;})}</tbody></table></section>
 </>;
}
