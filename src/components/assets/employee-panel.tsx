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
