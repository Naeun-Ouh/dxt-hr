import {vehicleAmount} from './project-set';
/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ROUTE_COLUMNS, RouteValues, RoutePreset, ExpenseCategory, EXPENSE_TABS, inCategory, routeValues, applyRoute의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type {ItemInput} from './types';
export const ROUTE_COLUMNS='id,employee_id,origin,destination,alias,fuel_amount,toll_amount,active,version';
export type RouteValues={origin:string;destination:string;alias:string;fuel_amount:number|null;toll_amount:number|null;active:boolean};
export type RoutePreset=RouteValues&{id:string;employee_id:string;version:number};
export type ExpenseCategory='ALL'|'GENERAL'|'FUEL'|'TOLL';
export const EXPENSE_TABS={ALL:'전체',GENERAL:'일반 경비',FUEL:'유류비',TOLL:'통행료'} as const;
/** inCategory: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function inCategory(row:ItemInput,category:ExpenseCategory){return category==='ALL'||(category==='GENERAL'?!['FUEL','TOLL'].includes(row.expense_type):row.expense_type===category);}
/** routeValues: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function routeValues(value:unknown):RouteValues{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['origin','destination','alias','fuel_amount','toll_amount','active'].includes(k)))throw new Error('경로 입력 형식을 확인해 주세요.');
 const v=value as RouteValues;
 if(typeof v.origin!=='string'||!v.origin.trim()||v.origin.trim().length>200||typeof v.destination!=='string'||!v.destination.trim()||v.destination.trim().length>200||typeof v.alias!=='string'||v.alias.length>100||typeof v.active!=='boolean'||[v.fuel_amount,v.toll_amount].some(n=>n!==null&&(!Number.isSafeInteger(n)||n<1||n>100000000)))throw new Error('출발지·도착지와 선택한 편도 금액을 확인해 주세요.');
 return {...v,origin:v.origin.trim(),destination:v.destination.trim(),alias:v.alias.trim()};
}
/** applyRoute: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function applyRoute(row:ItemInput,preset:RoutePreset):ItemInput{
 if(!['FUEL','TOLL'].includes(row.expense_type)||!preset.active)throw new Error('사용 가능한 이동 경로를 선택해 주세요.');
 const vehicle={project_or_trip_name:row.trip_context,trip_count:1,one_way_amount:0,...row.vehicle,origin:preset.origin,destination:preset.destination};
 const amount=row.expense_type==='FUEL'?preset.fuel_amount:preset.toll_amount;
 if(amount!==null)vehicle.one_way_amount=amount;
 return {...row,vehicle,amount:vehicleAmount(row.expense_type,vehicle.one_way_amount,vehicle.trip_count),legacy_summary:false};
}
