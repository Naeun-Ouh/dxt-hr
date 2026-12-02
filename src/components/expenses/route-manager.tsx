/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, @/components/ui/workspace, @/app/actions/expenses, @/lib/expenses/routes.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: routeLabel, RouteManager의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {MoneyInput} from '@/components/ui/money-input';
import {useState} from 'react';
import {Drawer} from '@/components/ui/workspace';
import {saveRoutePreset} from '@/app/actions/expenses';
import type {RoutePreset} from '@/lib/expenses/routes';
/** routeLabel: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export const routeLabel=(route:RoutePreset)=>`${route.alias?route.alias+' · ':''}${route.origin} → ${route.destination}`;
/** RouteManager: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function RouteManager({routes,onChange}:{routes:RoutePreset[];onChange:(routes:RoutePreset[])=>void}){
 const [open,setOpen]=useState(false),[editing,setEditing]=useState<RoutePreset|null|undefined>(),[busy,setBusy]=useState(false),[error,setError]=useState('');
 return <><button className="button" onClick={()=>setOpen(true)}>내 이동 경로</button><Drawer open={open} onClose={()=>{if(!busy){setOpen(false);setEditing(undefined);setError('');}}} title="내 이동 경로">
 <p>자주 사용하는 출발지·도착지와 선택한 편도 금액만 저장합니다. 경로를 직접 선택해야 입력되며 기존 경비는 바뀌지 않습니다.</p>{error&&<p role="alert" className="form-error">{error}</p>}
 <ul className="expense-card-list">{routes.map(r=><li key={r.id}><span>{routeLabel(r)} <small>{r.active?'사용 중':'비활성'}</small></span><button className="button" disabled={busy} onClick={()=>setEditing(r)} aria-label={`${routeLabel(r)} 수정`}>수정</button></li>)}</ul><button className="button" disabled={busy} onClick={()=>setEditing(null)}>+ 경로 등록</button>
 {editing!==undefined&&<form key={editing?.id||'new'} className="expense-card-form" onSubmit={async e=>{e.preventDefault();const form=new FormData(e.currentTarget);setBusy(true);setError('');try{const result=await saveRoutePreset(editing?.id||null,editing?.version||0,{origin:String(form.get('origin')),destination:String(form.get('destination')),alias:String(form.get('alias')),fuel_amount:form.get('fuel_amount')?Number(form.get('fuel_amount')):null,toll_amount:form.get('toll_amount')?Number(form.get('toll_amount')):null,active:form.has('active')});if('routes'in result&&result.routes){onChange(result.routes);setEditing(undefined);}else setError(('error'in result?result.error:undefined)||'경로 저장 실패');}finally{setBusy(false);}}}>
 <h3>{editing?'경로 수정':'경로 등록'}</h3><fieldset disabled={busy}><label>경로 별칭<input name="alias" maxLength={100} defaultValue={editing?.alias}/></label><label>출발지<input name="origin" required maxLength={200} defaultValue={editing?.origin}/></label><label>도착지<input name="destination" required maxLength={200} defaultValue={editing?.destination}/></label><label>기본 유류비 편도 금액<MoneyInput name="fuel_amount" min="1" max="100000000" step="1" defaultValue={editing?.fuel_amount??''}/></label><label>기본 통행료 편도 금액<MoneyInput name="toll_amount" min="1" max="100000000" step="1" defaultValue={editing?.toll_amount??''}/></label><label><input name="active" type="checkbox" defaultChecked={editing?.active??true}/>사용 가능한 경로</label><p className="grid-help">금액은 선택 사항입니다. 거리·유가 계산이나 자동 지급 기준으로 사용하지 않습니다.</p><div className="grid-actions"><button type="button" className="button" onClick={()=>setEditing(undefined)}>취소</button><button className="button primary">{busy?'저장 중…':'경로 저장'}</button></div></fieldset></form>}
 </Drawer></>;
}
