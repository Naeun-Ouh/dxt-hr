/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {requireCapability} from '@/lib/auth/access';
import {readRows} from '@/lib/operations/data';
export interface Holiday {id:string;day:string;name:string;kind:'STATUTORY'|'SUBSTITUTE'|'COMPANY';active:boolean;version:number;year:number}
export interface HolidayYear {year:number;version:number;source:string;source_version:string;verified_at:string}
/** holidayData: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function holidayData(){await requireCapability('EMPLOYEE_ACCESS');const [years,holidays]=await Promise.all([readRows<HolidayYear>('holiday_year','year,version,source,source_version,verified_at',{},'year'),readRows<Holiday>('holiday_calendar','id,day,name,kind,active,version,year',{},'day')]);return {years,holidays};}
