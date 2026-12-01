/**
 * [업무 안내 · Issue #67]
 * DXT Design System v2 공통 화면 표현: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {useEffect,useRef,type ReactNode} from 'react';
/** NavigationPanel: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function NavigationPanel({children}:{children:ReactNode}){
 const ref=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const media=window.matchMedia('(max-width:760px)');const update=()=>{if(ref.current)ref.current.open=!media.matches;};update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
 return <details ref={ref} className="navigation-panel" open><summary>메뉴</summary>{children}</details>;
}
