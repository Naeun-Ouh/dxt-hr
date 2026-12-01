/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 next/link, @/lib/permissions, @/lib/leave/weekend-data, @/lib/leave/data, @/lib/operations/data, ./weekend-forms.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: WeekendScreen의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import Link from 'next/link';
import {can,type Principal} from '@/lib/permissions';
import {weekendData} from '@/lib/leave/weekend-data';
import {leaveRpc} from '@/lib/leave/data';
import {readRows} from '@/lib/operations/data';
import {WeekendWorkspace} from './weekend-forms';
/** WeekendScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function WeekendScreen({review,principal}:{review:boolean;principal:Principal}){
 const [data,projects,employees]=await Promise.all([weekendData(review),leaveRpc<{id:string;name:string}[]>('own_project_catalog',{}),readRows<{id:string;name:string}>('employee','id,name')]);
 return <><div className="page-heading"><h1>{review?'주말근무 검토':'내 주말근무'}</h1><p>실제 근무 내역을 기록하고 팀 검토 이력을 남깁니다.</p></div><div className="button-row"><Link className="button" href="/leave">내 휴가</Link><Link className="button" href="/leave/weekend-work">내 주말근무</Link>{can(principal,'TEAM_LEAVE_APPROVE')&&<Link className="button" href="/leave/weekend-work/approvals">주말근무 검토</Link>}</div><p className="asset-notice">현재는 근무 사실 확인 단계입니다. 표시 일수는 참고 계산이며 대휴 잔액·임금에는 반영하지 않습니다. 지급 정책 확정 후 별도 처리합니다. 팀장 본인 근무는 승인자 정책 확인 전까지 대기합니다.</p><WeekendWorkspace {...data} review={review} names={Object.fromEntries(employees.map(e=>[e.id,e.name]))} projects={projects}/></>;
}
