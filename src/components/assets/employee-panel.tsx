/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 장비 보유·인계와 비밀 계정 정보.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 next/link, @/lib/assets/data, @/lib/assets/types, @/components/ui/primitives.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: EmployeeAssets의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 장비 보유·인계와 비밀 계정 정보: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import Link from 'next/link';
import {employeeAssets} from '@/lib/assets/data';
import {ASSET_TYPES,ASSET_STATUSES} from '@/lib/assets/types';
import {SectionCard,DataTable,EmptyState,StatusTag} from '@/components/ui/primitives';
/** EmployeeAssets: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function EmployeeAssets({employeeId}:{employeeId:string}){
 const {assets,own}=await employeeAssets(employeeId);
 return <SectionCard><div className="heading-row"><h2>현재 사용 장비</h2>{own&&<Link className="button" href="/assets/me">내 장비 · 인계 및 전체 이력</Link>}</div>
 {assets.length?<DataTable head={['구분','모델','시리얼 번호','운영 상태','지급일','상세']} label="직원 현재 장비">{assets.map(a=><tr key={a.id}><td>{ASSET_TYPES[a.type]}</td><td>{a.model}</td><td>{a.serial_number}</td><td><StatusTag status={a.status}>{ASSET_STATUSES[a.status]}</StatusTag></td><td>{a.assigned_at?.slice(0,10)||'—'}</td><td><Link href={own?`/assets/me/${a.id}`:`/admin/assets/${a.id}`}>장비 상세</Link></td></tr>)}</DataTable>:<EmptyState>현재 지급된 장비가 없습니다.</EmptyState>}
 {assets.length===100&&<p className="muted">표시 한도 100건입니다. 장비 화면에서 전체 내역을 확인하세요.</p>}
 </SectionCard>;
}
