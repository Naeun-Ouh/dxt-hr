/**
 * [업무 안내 · Issue #67]
 * 공식 투입 근거에 따른 이월 대상 검토: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {carryoverWorkspace} from '@/lib/carryover/data';
import {CarryoverWorkspace} from './workspace';
/** CarryoverScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function CarryoverScreen({admin=false}:{admin?:boolean}){return <CarryoverWorkspace admin={admin} {...await carryoverWorkspace(admin)}/>;}
