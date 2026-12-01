/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: DXT Design System v2 공통 화면 표현.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: WorkToolbar, GridToolbar, SearchInput, FilterPopover, Modal, Drawer, DisclosurePanel, RowExpansion의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * DXT Design System v2 공통 화면 표현: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {useEffect,useId,useRef,useState,type ReactNode,type InputHTMLAttributes} from 'react';

/** Presentation only: render only data already authorized by the caller. */
/** WorkToolbar: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function WorkToolbar({children,actions,label='검색 및 작업'}:{children?:ReactNode;actions?:ReactNode;label?:string}){
 return <div className="work-toolbar" role="group" aria-label={label}><div className="work-toolbar-controls">{children}</div>{actions&&<div className="work-toolbar-actions">{actions}</div>}</div>;
}
export const GridToolbar=WorkToolbar;
/** SearchInput: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function SearchInput({label,...props}:InputHTMLAttributes<HTMLInputElement>&{label:string}){return <input {...props} className={`work-search ${props.className||''}`} type="search" aria-label={label}/>;}
/** FilterPopover: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function FilterPopover({children,count=0}:{children:ReactNode;count?:number}){
 const [open,setOpen]=useState(false),id=useId(),button=useRef<HTMLButtonElement>(null);
 return <div className="filter-popover" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);button.current?.focus();}}}>
 <button ref={button} type="button" className="button" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)}>필터{count?` ${count}`:''} ▾</button>
 {open&&<div id={id} className="filter-popover-panel">{children}</div>}</div>;
}
/** Modal: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function Modal({open,onClose,title,children,drawer=false}:{open:boolean;onClose:()=>void;title:string;children:ReactNode;drawer?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),heading=useId();
 useEffect(()=>{const dialog=ref.current;if(!dialog)return;if(open&&!dialog.open)dialog.showModal();if(!open&&dialog.open)dialog.close();},[open]);
 return <dialog ref={ref} className={`work-dialog${drawer?' work-drawer':''}`} aria-labelledby={heading} onKeyDown={e=>{
 if(e.key!=='Tab')return;
 const controls=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled):not([type=hidden]),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')).filter(el=>el.getClientRects().length>0);
 const first=controls[0],last=controls.at(-1);
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
 }} onCancel={e=>{e.preventDefault();onClose();}} onClose={onClose}>
 <header className="work-dialog-heading"><h2 id={heading}>{title}</h2><button type="button" className="button" aria-label={`${title} 닫기`} onClick={onClose}>닫기</button></header><div className="work-dialog-body">{open&&children}</div></dialog>;
}
/** Drawer: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function Drawer(props:Omit<React.ComponentProps<typeof Modal>,'drawer'>){return <Modal {...props} drawer/>;}
/** DisclosurePanel: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function DisclosurePanel({label,title,children,drawer=false}:{label:string;title:string;children:ReactNode;drawer?:boolean}){
 const [open,setOpen]=useState(false);
 return <><button type="button" className="button" onClick={()=>setOpen(true)}>{label}</button><Modal open={open} onClose={()=>setOpen(false)} title={title} drawer={drawer}>{children}</Modal></>;
}
/** RowExpansion: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function RowExpansion({cells,children,label,colSpan}:{cells:ReactNode;children:ReactNode;label:string;colSpan:number}){
 const [open,setOpen]=useState(false),id=useId();
 return <><tr>{cells}<td><button className="button text size-small" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)}>{label} {open?'▴':'▾'}</button></td></tr>{open&&<tr className="work-expanded-row"><td colSpan={colSpan}><div id={id}>{children}</div></td></tr>}</>;
}
