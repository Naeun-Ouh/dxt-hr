/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/components/ui/primitives, react, @/lib/contracts/seal-actions, @/lib/contracts/types.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: SealForm의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import { Button } from '@/components/ui/primitives';
import {useActionState,useEffect,useState} from 'react';
import {uploadCompanySeal,deactivateCompanySeal,type SealResult} from '@/lib/contracts/seal-actions';
import type {CompanySeal} from '@/lib/contracts/types';
const initial:SealResult={};
/** SealForm: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function SealForm({active}:{active?:CompanySeal}){
 const [state,submit,pending]=useActionState(uploadCompanySeal,initial);
 const [stop,stopSubmit,stopping]=useActionState(deactivateCompanySeal,initial);
 const [file,setFile]=useState<File>(),[preview,setPreview]=useState('');
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview);},[preview]);
 return <div className="seal-editor">
 <form action={submit} className="surface contract-panel" aria-busy={pending}>
 <div><span className="contract-eyebrow">COMPANY SEAL</span><h2>{active?'새 직인으로 교체':'회사 직인 등록'}</h2><p className="contract-muted">새 직인은 이후 회사 서명부터 적용됩니다. 완료된 계약에는 영향을 주지 않습니다.</p></div>
 <input type="hidden" name="expected" value={active?.id||''}/>
 <fieldset disabled={pending}><label>회사명<input name="company" defaultValue={active?.company_name||'DXT'} required maxLength={100}/></label><label>대표자명<input name="representative" defaultValue={active?.representative_name||''} required maxLength={100}/></label>
 <label className="seal-upload">직인 이미지<input name="seal" type="file" accept="image/png" required onChange={e=>{const next=e.target.files?.[0];setFile(next);setPreview(next?URL.createObjectURL(next):'');}}/><small>투명 배경 PNG 권장 · 최대 1MB · 가로/세로 2,048px 이하</small></label>
 {preview&&<div className="seal-local-preview"><img src={preview} alt="업로드할 직인 미리보기" width={120} height={120}/><span>업로드 전 미리보기</span></div>}
 <Button variant="primary" className="contract-cta" loading={pending} disabled={!file}>{pending?'검증 및 저장 중…':active?'직인 교체 및 활성화':'직인 등록 및 활성화'}</Button></fieldset>
 {state.error&&<p role="alert" className="error-notice">{state.error}</p>}{state.success&&<p role="status" className="success-notice">{state.success}</p>}
 </form>
 {active&&<form action={stopSubmit} className="surface contract-panel seal-stop"><input type="hidden" name="expected" value={active.id}/><h2>직인 없이 서명하기</h2><p>사용을 중지해도 계약 서명은 가능합니다. 이미 회사 서명된 계약은 당시 직인을 유지합니다.</p><Button variant="danger" loading={stopping}>{stopping?'처리 중…':'직인 사용 중지'}</Button>{stop.error&&<p role="alert">{stop.error}</p>}{stop.success&&<p role="status">{stop.success}</p>}</form>}
 </div>;
}
