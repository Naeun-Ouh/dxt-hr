/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 입퇴사·공지·경조사 운영.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, next/link, @/components/ui/primitives, @/components/ui/workspace, @/lib/operations/lifecycle, @/lib/operations/types.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: LifecycleWorkspace의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 입퇴사·공지·경조사 운영: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {useState} from 'react';
import Link from 'next/link';
import {DataTable,StatusTag} from '@/components/ui/primitives';
import {WorkToolbar,SearchInput} from '@/components/ui/workspace';
import {lifecycleReadiness,type LifecycleTask} from '@/lib/operations/lifecycle';
import type {OperationCase} from '@/lib/operations/types';
import type {Person} from '@/lib/operations/data';
/** LifecycleWorkspace: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function LifecycleWorkspace({records,people,tasks,today}:{records:OperationCase[];people:Person[];tasks:LifecycleTask[];today:string}){
 const [search,setSearch]=useState(''),[kind,setKind]=useState('ALL'),[status,setStatus]=useState('OPEN');
 const person=(id:string)=>people.find(p=>p.id===id);
 const rows=records.filter(r=>(kind==='ALL'||r.kind===kind)&&(status==='ALL'||Boolean(r.completed_at)===(status==='DONE'))&&`${person(r.employee_id)?.name||''} ${person(r.employee_id)?.title||''}`.toLowerCase().includes(search.toLowerCase()));
 return <><WorkToolbar><SearchInput label="입퇴사 업무 검색" placeholder="직원 이름·직책 검색" value={search} onChange={e=>setSearch(e.target.value)}/><label>업무 <select value={kind} onChange={e=>setKind(e.target.value)}><option value="ALL">전체 업무</option><option value="onboarding">온보딩</option><option value="offboarding">오프보딩</option></select></label><label>처리 상태 <select value={status} onChange={e=>setStatus(e.target.value)}><option value="OPEN">진행 중</option><option value="DONE">완료</option><option value="ALL">전체</option></select></label></WorkToolbar><DataTable label="입퇴사 업무 목록" head={['직원','업무','기준일','확인 항목','상태','바로가기']}>{rows.map(r=>{const p=person(r.employee_id),ready=lifecycleReadiness(r,tasks,today);return <tr key={r.id}><td><Link href={`/admin/lifecycle/${r.employee_id}`}>{p?.name||'직원 정보 확인'}</Link><div className="muted">{p?.title}</div></td><td>{r.kind==='onboarding'?'온보딩':'오프보딩'}</td><td>{r.kind==='onboarding'?p?.hire_date:r.resignation_date||'미입력'}</td><td>{ready.checks.join(' · ')||'추가 확인 항목 없음'}</td><td><StatusTag tone={r.completed_at?'success':ready.checks.length?'warning':'info'}>{ready.label}</StatusTag></td><td><Link className="button size-small" href={`/admin/${r.kind}/${r.id}`}>{r.completed_at?'이력 보기':'체크리스트 열기'}</Link></td></tr>;})}{!rows.length&&<tr><td colSpan={6}>현재 조건에 해당하는 입퇴사 업무가 없습니다. 직원 등록 후 기존 온보딩 또는 퇴사 등록으로 시작하세요.</td></tr>}</DataTable></>;
}
