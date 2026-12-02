/**
 * [업무 안내 · Issue #67]
 * DXT Design System v2 공통 화면 표현: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
/** 금액 입력만 공통 처리한다. 화면은 쉼표, 폼/API 값은 쉼표 없는 문자열이다.
 * 입력 오류는 이전 정상값을 보존하며 공란을 0으로 만들지 않는다. 계산/권한은 호출 업무에서 재검증한다. */
import {useLayoutEffect,useRef,useState,type InputHTMLAttributes} from 'react';
import {formatMoney,moneyValue} from '@/lib/money';
type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'defaultValue'|'onChange'|'type'> & {value?:string|number|null;defaultValue?:string|number|null|readonly string[];onValue?:(value:string)=>void;decimal?:boolean;negative?:boolean;selectOnFocus?:boolean;onValidityChange?:(valid:boolean)=>void};
/** MoneyInput: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function MoneyInput({value,defaultValue,name,onValue,decimal=false,negative=false,selectOnFocus=false,onValidityChange,onFocus,onMouseUp,onKeyDown,onPaste,style,...props}:Props){
 const [local,setLocal]=useState(String(value??defaultValue??'')),[error,setError]=useState('');const input=useRef<HTMLInputElement>(null),caret=useRef<number|null>(null),selectMouse=useRef(false);
 const raw=value===undefined?local:value===null?'':typeof value==='number'&&!Number.isFinite(value)?local:String(value),shown=formatMoney(raw,'');
 useLayoutEffect(()=>{if(caret.current!==null&&input.current){input.current.setSelectionRange(caret.current,caret.current);caret.current=null;}});
 function change(text:string,position:number){const next=moneyValue(text.replaceAll(',',''),{decimal,negative});if(next===null){setLocal(raw);onValidityChange?.(false);setError('숫자와 올바른 천 단위 쉼표만 입력하세요.');if(input.current){input.current.value=shown;input.current.setCustomValidity('금액을 확인하세요.');}return;}
  setError('');onValidityChange?.(true);input.current?.setCustomValidity('');const before=text.slice(0,position).replaceAll(',','').length,formatted=formatMoney(next,'');let n=0,pos=0;while(pos<formatted.length&&n<before){if(formatted[pos]!==',')n++;pos++;}caret.current=pos;setLocal(next);onValue?.(next);
 }
 return <><input {...props} ref={input} type="text" inputMode={decimal?'decimal':'numeric'} value={shown} style={{textAlign:'right',fontVariantNumeric:'tabular-nums',...style}} aria-invalid={!!error||props['aria-invalid']} onFocus={e=>{onFocus?.(e);if(selectOnFocus){selectMouse.current=true;e.currentTarget.select();}}} onMouseUp={e=>{onMouseUp?.(e);if(selectMouse.current){e.preventDefault();e.currentTarget.select();selectMouse.current=false;}}} onKeyDown={e=>{selectMouse.current=false;onKeyDown?.(e);if(e.defaultPrevented)return;const el=e.currentTarget,p=el.selectionStart??0;if(p===el.selectionEnd&&e.key==='Backspace'&&el.value[p-1]===',')el.setSelectionRange(p-1,p-1);if(p===el.selectionEnd&&e.key==='Delete'&&el.value[p]===',')el.setSelectionRange(p+1,p+1);}} onPaste={e=>{if(/[\t\r\n]/.test(e.clipboardData.getData('text/plain'))){onPaste?.(e);return;}const paste=e.clipboardData.getData('text/plain');e.preventDefault();if(moneyValue(paste,{decimal,negative})===null){setLocal(raw);onValidityChange?.(false);setError('금액 붙여넣기 형식을 확인하세요.');input.current?.setCustomValidity('금액을 확인하세요.');}else{const el=e.currentTarget,start=el.selectionStart??0,end=el.selectionEnd??el.value.length;const text=el.value.slice(0,start)+paste+el.value.slice(end);change(text,start+paste.length);}}} onChange={e=>change(e.target.value,e.target.selectionStart??e.target.value.length)}/>{name&&<input type="hidden" name={name} value={raw} disabled={props.disabled}/>} {error&&<small role="alert">{error}</small>}</>;
}
