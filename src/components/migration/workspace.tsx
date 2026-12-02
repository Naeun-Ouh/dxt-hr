/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, ./workspace.module.css, @/components/ui/primitives, @/lib/migration/dry-run, @/lib/migration/review.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: MigrationReview의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {MoneyInput} from '@/components/ui/money-input';
import {formatMoney} from '@/lib/money';
import { useRef, useState } from 'react';
import styles from './workspace.module.css';
import { Alert, Button, DataTable, FormField, PageHeader, SectionCard, StatusTag } from '@/components/ui/primitives';
import type { Mapping } from '@/lib/migration/dry-run';
import type { ReviewReport } from '@/lib/migration/review';
const initial:Mapping={version:'review-1',reviewedSourceSha256:'',asOf:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Seoul'}),employees:{},expected:{records:0,assets:0,expenseAmount:0,historyPeriods:0},exclusions:[]};
/** MigrationReview: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function MigrationReview({people}:{people:{id:string;name:string;company_email:string}[]}){
 const [source,setSource]=useState<File|null>(null),[hash,setHash]=useState(''),[text,setText]=useState(JSON.stringify(initial,null,2)),[report,setReport]=useState<ReviewReport|null>(null),[reviewed,setReviewed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[legacyKey,setLegacyKey]=useState(''),[employee,setEmployee]=useState('');
 const [rowSearch,setRowSearch]=useState(''),[rowPage,setRowPage]=useState(0);
 const generation=useRef(0);
 function invalidate(){generation.current++;setReport(null);setRowPage(0);setReviewed(false);setError('');setBusy(false);}
 function update(value:string){invalidate();setText(value);}
 function patch(change:Partial<Mapping>){try{update(JSON.stringify({...JSON.parse(text),...change},null,2));}catch{setError('매핑 JSON 형식을 먼저 확인해 주세요.');}}
 async function selectSource(file:File|undefined){invalidate();setSource(null);setHash('');if(!file)return;if(file.size>3*1024*1024||!(/\.(json|xlsx)$/i.test(file.name))){setError('JSON 또는 XLSX 원본은 최대 3 MiB입니다.');return;}const token=generation.current;try{const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());if(token!==generation.current)return;setSource(file);setHash(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join(''));}catch{if(token===generation.current)setError('원본 파일을 읽지 못했습니다. 다시 선택해 주세요.');}}
 async function preview(){if(!source)return;invalidate();const token=generation.current;setBusy(true);try{const form=new FormData();form.set('source',source);form.set('mapping',text);const response=await fetch('/api/migration-review',{method:'POST',body:form,cache:'no-store'});const result=await response.json();if(token!==generation.current)return;if(!response.ok)throw new Error();setReport(result);}catch{if(token===generation.current)setError('검증하지 못했습니다. 파일 크기, 매핑 형식과 직원 연결을 확인해 주세요.');}finally{if(token===generation.current)setBusy(false);}}
 function exportReport(){if(!report)return;const artifact={...report,localReview:reviewed&&report.reviewStatus==='READY_FOR_REVIEW'?'ACKNOWLEDGED':'NOT_REVIEWED',applyAuthorized:false};const url=URL.createObjectURL(new Blob([JSON.stringify(artifact,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='migration-review.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 let mapping:Mapping|null=null;try{const value=JSON.parse(text);if(value&&typeof value==='object'&&typeof value.version==='string'&&typeof value.asOf==='string'&&value.employees&&typeof value.employees==='object'&&!Array.isArray(value.employees)&&Object.values(value.employees).every(id=>typeof id==='string')&&value.expected&&Object.values(value.expected).every(n=>typeof n==='number'))mapping=value;}catch{}
 const visibleRows=report?.records.filter(row=>`${row.provenance.sheet} ${row.provenance.row} ${row.key} ${row.decision}`.toLowerCase().includes(rowSearch.toLowerCase()))??[];
 return <><PageHeader title="데이터 이관 검토" description="원본과 매핑을 대사하는 읽기 전용 검증 작업 공간"/><Alert title="실제 반영 없음">이 화면은 데이터나 파일을 저장하지 않습니다. 검토 결과는 반영 승인이나 직원 이력의 증명이 아닙니다. 원본 근거와 제외 내역을 별도로 확인하세요. 내려받은 결과는 민감 자료로 보관하세요.</Alert>
 {error&&<Alert tone="error">{error}</Alert>}
 <SectionCard className={styles.card}><h2>1. 원본과 검증 기준</h2><div className={styles.fields}><FormField name="source" label="원본 파일" hint="JSON / XLSX · 최대 3 MiB"><input type="file" accept=".json,.xlsx" onChange={e=>void selectSource(e.target.files?.[0])}/></FormField><FormField name="mapping-file" label="기존 매핑 불러오기" hint="JSON · 최대 512 KiB"><input type="file" accept=".json" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;invalidate();const token=generation.current;if(file.size>512*1024){setError('매핑 파일이 너무 큽니다.');return;}try{const value=await file.text();if(token===generation.current)setText(value);}catch{if(token===generation.current)setError('매핑 파일을 읽지 못했습니다. 다시 선택해 주세요.');}}}/></FormField></div>
 <p>원본 SHA-256: <code style={{overflowWrap:'anywhere'}}>{hash||'파일을 선택해 주세요.'}</code></p><Button disabled={!hash} onClick={()=>patch({reviewedSourceSha256:hash})}>이 원본을 검증 기준으로 지정</Button>
 <div className={styles.fields}><FormField name="version" label="매핑 버전"><input value={mapping?.version??''} onChange={e=>patch({version:e.target.value})}/></FormField><FormField name="asOf" label="검증 기준일"><input type="date" value={mapping?.asOf??''} onChange={e=>patch({asOf:e.target.value})}/></FormField></div>
 <h3>직원 연결</h3><div className="filter-bar"><input aria-label="원본 직원 키" placeholder="원본 직원 키" value={legacyKey} onChange={e=>setLegacyKey(e.target.value)}/><select aria-label="연결할 직원" value={employee} onChange={e=>setEmployee(e.target.value)}><option value="">직원 선택</option>{people.map(p=><option key={p.id} value={p.id}>{p.name} · {p.company_email}</option>)}</select><Button disabled={!legacyKey.trim()||!employee} onClick={()=>{patch({employees:{...mapping?.employees,[legacyKey.trim()]:employee}});setLegacyKey('');setEmployee('');}}>직원 연결 추가</Button></div>
 <DataTable head={['원본 직원 키','직원','관리']} label="직원 매핑"><>{Object.entries(mapping?.employees??{}).map(([key,id])=><tr key={key}><td>{key}</td><td>{people.find(p=>p.id===id)?.name??'직원 확인 필요'}</td><td><Button size="small" onClick={()=>{const next={...mapping?.employees};delete next[key];patch({employees:next});}}>연결 삭제</Button></td></tr>)}</></DataTable>
 <h3>원본 대사 기준</h3><div className={styles.totals}>{([['records','원본 행 수'],['assets','장비 수'],['expenseAmount','총 경비 금액'],['historyPeriods','이력 기간 수']] as const).map(([key,label])=><FormField name={key} label={label} key={key}>{key==='expenseAmount'?<MoneyInput value={mapping?.expected?.[key]??0} onValue={value=>patch({expected:{...(mapping?.expected??initial.expected),[key]:Number(value)}})}/>:<input type="number" min="0" step="1" value={mapping?.expected?.[key]??0} onChange={e=>patch({expected:{...(mapping?.expected??initial.expected),[key]:Number(e.target.value)}})}/>}</FormField>)}</div>
 <details><summary>전체 매핑 / 제외 내역 / Excel 행 연결</summary><p>Excel의 행별 원본 위치와 직원 키, 제외 이유는 기존 오프라인 매핑 형식을 사용합니다. 제외한 행도 원본 대사 기준에 포함하세요.</p><textarea aria-label="전체 매핑 JSON" rows={16} style={{width:'100%'}} value={text} onChange={e=>update(e.target.value)}/></details>
 <Button variant="primary" loading={busy} disabled={!source||!mapping} onClick={()=>void preview()}>읽기 전용 검증</Button></SectionCard>
 {report&&<SectionCard className={styles.card}><h2>2. 검증 결과 <StatusTag tone={report.reviewStatus==='BLOCKED'?'error':'success'}>{report.reviewStatus==='BLOCKED'?'오류 해결 필요':'검토 가능'}</StatusTag></h2><p>후보 {report.counts.candidates} · 거절 {report.counts.rejected} · 제외 {report.counts.excluded}</p><p style={{overflowWrap:'anywhere'}}>매핑 SHA-256: <code>{report.mappingSha256}</code></p>
 <DataTable head={['대사 항목','기준','결과']} label="대사 결과">{Object.entries(report.expected).map(([key,value])=><tr key={key}><td>{{records:'행 수',assets:'장비 수',expenseAmount:'경비 금액',historyPeriods:'이력 기간 수'}[key]}</td><td>{key==='expenseAmount'?formatMoney(value):value.toLocaleString()}</td><td>{key==='expenseAmount'?formatMoney(report.totals.expenseAmount):report.totals[key as keyof typeof report.totals].toLocaleString()}</td></tr>)}</DataTable>
 <DataTable head={['수준','진단 코드','원본 키 해시']} label="검증 진단">{report.diagnostics.map((d,i)=><tr key={i}><td>{d.severity}</td><td>{d.code}</td><td>{d.rowKey??'전체 원본'}</td></tr>)}</DataTable>
 <h3>행별 원본 검토</h3><input type="search" aria-label="검증 행 검색" placeholder="시트 / 행 / 판정 검색" value={rowSearch} onChange={e=>{setRowSearch(e.target.value);setRowPage(0);}}/><DataTable head={['원본 위치','유형','판정','키 해시']} label="행별 검증 결과">{visibleRows.slice(rowPage*25,rowPage*25+25).map((row,i)=><tr key={`${row.key}-${i}`}><td>{row.provenance.sheet} · {row.provenance.row}</td><td>{row.kind}</td><td>{row.decision}</td><td style={{overflowWrap:'anywhere'}}>{row.key}</td></tr>)}</DataTable><div className="page-actions"><Button disabled={rowPage===0} onClick={()=>setRowPage(v=>v-1)}>이전 행</Button><span>{rowPage+1} / {Math.max(1,Math.ceil(visibleRows.length/25))} · {visibleRows.length}개</span><Button disabled={(rowPage+1)*25>=visibleRows.length} onClick={()=>setRowPage(v=>v+1)}>다음 행</Button></div><p>경고와 제외 내역도 직접 확인하세요.</p><label className="checkbox"><input type="checkbox" disabled={report.reviewStatus!=='READY_FOR_REVIEW'} checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>원본 근거, 직원 연결, 대사 및 경고를 검토했습니다.</label><Button onClick={exportReport}>{reviewed?'검토 결과 내보내기':'진단 결과 내보내기'}</Button></SectionCard>}</>;
}
