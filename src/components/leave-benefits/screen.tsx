/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/components/ui/primitives, @/lib/leave-benefits/data, ./workspace.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: LeaveBenefitsScreen의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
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
