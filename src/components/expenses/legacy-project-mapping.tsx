/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, next/navigation, @/app/actions/legacy-project.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: LegacyProjectMapping의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {reviewLegacyProject} from '@/app/actions/legacy-project';
/** LegacyProjectMapping: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function LegacyProjectMapping({itemId,current,projects}:{itemId:string;current:string|null;projects:{id:string;name:string}[]}){
 const [project,setProject]=useState(current||''),[reason,setReason]=useState(''),[approved,setApproved]=useState(false),[message,setMessage]=useState(''),[pending,start]=useTransition(),router=useRouter();
 return <form style={{display:'grid',gap:8,marginBlock:12}} action={()=>start(async()=>{const result=await reviewLegacyProject(itemId,project,current,reason);setMessage(result.error||'연결·정정 이력을 저장했습니다. 원본 금액과 거래는 유지됩니다.');if(result.ok){setApproved(false);setReason('');router.refresh();}})}>
 <label className="field">연결할 공식 프로젝트<select aria-label="과거 경비 프로젝트" value={project} onChange={e=>{setProject(e.target.value);setApproved(false);}}><option value="">선택</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <label className="field">연결·정정 근거<input aria-label="프로젝트 연결 근거" maxLength={2000} value={reason} onChange={e=>{setReason(e.target.value);setApproved(false);}}/></label>
 <label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>근거를 검토했으며 이 프로젝트 연결·정정을 승인합니다.</label>
 <button className="button" disabled={pending||!approved||!project||project===current||!reason.trim()}>{pending?'저장 중…':'프로젝트 연결·정정 저장'}</button>{message&&<p role="status">{message}</p>}
 </form>;
}
