/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {PageHeader} from '@/components/ui/primitives';
import {benefitData} from '@/lib/leave-benefits/data';
import {BenefitWorkspace} from './workspace';
/** LeaveBenefitsScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function LeaveBenefitsScreen(){const data=await benefitData();return <><PageHeader title="대휴 · 이월 반영" description="확정된 근거와 기존 원장을 대조한 뒤 회사 복지 재원을 반영합니다."/><p className="asset-notice">주말근무 대휴는 회사 복지이며 임금·수당을 대체하지 않습니다. 이월은 연말 사용·대기 내역을 마감한 다음 회계연도에만 반영합니다. 실제 사용·법정 권리 소멸·급여 정산을 자동 처리하지 않습니다.</p><BenefitWorkspace {...data}/></>;}
