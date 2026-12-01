/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 next/link, react, @/components/ui/primitives, @/components/ui/workspace, @/lib/contracts/types, @/lib/contracts/register.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ContractRegister의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import Link from 'next/link';
import {useState} from 'react';
import {DataTable,EmptyState,StatusTag,SummaryStrip} from '@/components/ui/primitives';
import {GridToolbar,SearchInput} from '@/components/ui/workspace';
import {STATUS_LABELS,seoulTime} from '@/lib/contracts/types';
import {matchesContract,overdue,seoulDate,type ContractEntry} from '@/lib/contracts/register';
/** ContractRegister: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function ContractRegister({rows,admin,today}:{rows:ContractEntry[];admin:boolean;today:string}){
 const [search,setSearch]=useState(''),[status,setStatus]=useState(''),[from,setFrom]=useState(''),[until,setUntil]=useState('');
 const visible=rows.filter(r=>matchesContract(r,status,today,admin)&&`${r.name} ${r.email} 근로계약 ${seoulDate(r.createdAt)} ${r.sentAt?seoulDate(r.sentAt):''} ${r.dueDate||''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())&&(!from||Boolean(r.sentAt&&seoulDate(r.sentAt)>=from))&&(!until||Boolean(r.sentAt&&seoulDate(r.sentAt)<=until)));
 const cards=[['REVIEW',admin?'발송 전 검토':'서명 필요'],['SIGNING','서명 진행'],['COMPANY','회사 서명 대기'],['ARCHIVE','완료됨'],['PAST','과거 계약'],['OVERDUE','기한 초과']];
 return <><SummaryStrip>{cards.map(([filter,label])=><button key={filter} type="button" className="surface ui-summary contract-status-filter" aria-pressed={status===filter} onClick={()=>setStatus(status===filter?'':filter)}><span>{label}</span><strong>{rows.filter(r=>matchesContract(r,filter,today,admin)).length}<small>건</small></strong></button>)}</SummaryStrip>
 <GridToolbar><SearchInput label="계약 검색" placeholder="직원 · 이메일 · 근로계약 · 날짜 검색" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="계약 상태" value={status} onChange={e=>setStatus(e.target.value)}><option value="">전체 상태</option>{cards.map(([v,l])=><option key={v} value={v}>{l}</option>)}{Object.entries(STATUS_LABELS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><label>요청일 시작<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>요청일 종료<input type="date" value={until} min={from} onChange={e=>setUntil(e.target.value)}/></label><button className="button" onClick={()=>{setSearch('');setStatus('');setFrom('');setUntil('');}}>초기화</button><span>{visible.length}건</span></GridToolbar>
 <DataTable label="근로계약 목록" head={['직원 / 이메일','계약','상태','요청일 (서울)','서명 기한','다음 단계']}>{visible.map(r=><tr key={r.id}><td><strong>{r.name}</strong><small className="contract-email">{r.email}</small></td><td>근로계약 · v{r.version}<small className="contract-email">생성 {seoulDate(r.createdAt)}</small></td><td><StatusTag status={r.status}>{STATUS_LABELS[r.status]}</StatusTag></td><td>{seoulTime(r.sentAt)}</td><td><span className="contract-due-cell"><span>{r.dueDate||'미설정'}</span>{overdue(r,today)&&<StatusTag tone="warning">기한 초과</StatusTag>}</span></td><td><Link className="text-link" href={`${admin?'/admin/contracts':'/contracts/me'}/${r.id}`}>{['DRAFT','READY_TO_SEND'].includes(r.status)?'발송 전 검토':r.status==='COMPLETED'?'완료 문서 보기':!admin&&['SENT','VIEWED'].includes(r.status)?'계약 확인 및 서명':'상세 보기'} →</Link></td></tr>)}</DataTable>{!visible.length&&<EmptyState>조건에 맞는 근로계약이 없습니다.</EmptyState>}<p className="muted">서명 기한은 서울 기준 안내이며 기한 초과로 계약이 자동 만료되거나 서명이 차단되지 않습니다.</p></>;
}
