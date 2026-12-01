/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 장비 보유·인계와 비밀 계정 정보.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/components/ui/primitives, node:crypto, @/lib/assets/data, @/lib/assets/types, @/lib/employees/data, ./forms.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: MyAssets의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 장비 보유·인계와 비밀 계정 정보: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { PageHeader, StatusTag, Alert, DataTable, SummaryStrip, KPIStat } from '@/components/ui/primitives';
import { randomUUID } from 'node:crypto';
import { myAssetRecords,transferRecipients } from '@/lib/assets/data';
import { ASSET_TYPES,ASSET_STATUSES,assignmentResult,type AssetTransfer } from '@/lib/assets/types';
import type { SearchParams } from '@/lib/employees/data';
import { TransferForm,ResolveTransfer } from './forms';
/** date: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const date=(value:string)=>new Date(value).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'});
/** isoDate: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const isoDate=(value:string)=>new Date(value).toLocaleDateString('en-CA',{timeZone:'Asia/Seoul'});
/** TransferCard: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function TransferCard({transfer:t,incoming=false}:{transfer:AssetTransfer;incoming?:boolean}){
 return <article className="asset-card"><div className="heading-row"><span className="asset-type">{ASSET_TYPES[t.asset_type]}</span><StatusTag status="PENDING">{incoming?'인수 확인 필요':'인계 완료 / 상대 확인 대기'}</StatusTag></div>
 <h3>{t.asset_model||ASSET_TYPES[t.asset_type]}</h3><dl><div><dt>Serial Number</dt><dd>{t.serial_number}</dd></div><div><dt>{incoming?'지급자':'수신자'}</dt><dd>{incoming?t.sender_name:t.recipient_name}</dd></div><div><dt>인계일</dt><dd>{date(t.handoff_date)}</dd></div><div><dt>등록일</dt><dd>{date(t.requested_at)}</dd></div></dl>
 {t.memo&&<p className="transfer-memo">{t.memo}</p>}{incoming&&<ResolveTransfer id={t.id} mode="confirm"/>}</article>;
}
/** MyAssets: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function MyAssets({id,query}:{id?:string;query:SearchParams}){
 const [records,people]=await Promise.all([myAssetRecords(id),transferRecipients()]);
 const {me,assets,assignments,transfers}=records;
 const outgoing=transfers.filter(t=>t.sender_id===me&&t.state==='PENDING');
 const incoming=transfers.filter(t=>t.recipient_id===me&&t.state==='PENDING');
 const current=assets.filter(a=>!outgoing.some(t=>t.asset_id===a.id));
 const past=assignments.filter(a=>a.state==='RETURNED');
 const today=isoDate(new Date().toISOString());
 return <><PageHeader title="내 장비" description="현재 보유 장비와 인계·인수 상태, 나의 지급 이력을 확인합니다."/>
 <SummaryStrip><KPIStat label="현재 사용" value={current.length} unit="대"/><KPIStat label="받을 장비" value={incoming.length} unit="대"/><KPIStat label="인계 대기" value={outgoing.length} unit="대"/><KPIStat label="수리/분실" value={assets.filter(a=>['REPAIR','LOST'].includes(a.status)).length} unit="대"/></SummaryStrip>
 {query.saved&&<p role="status" className="success-banner">처리했습니다.</p>}
 <section aria-labelledby="current-assets" className="asset-section"><h2 id="current-assets">현재 장비 <span>{current.length}</span></h2>
 {current.length?<DataTable head={['상태','유형 / 모델','S/N','지급일','인계']}>{current.map(a=>{const assignment=assignments.find(h=>h.asset_id===a.id&&h.state==='ACTIVE');return <tr className="asset-card" key={a.id}><td><StatusTag status={a.status}>{ASSET_STATUSES[a.status]}</StatusTag></td><td>{ASSET_TYPES[a.type]}<h3>{a.model||ASSET_TYPES[a.type]}</h3></td><td>{a.serial_number}</td><td>{a.assigned_at?date(a.assigned_at):'—'}</td><td>{assignment&&<TransferForm assetId={a.id} assignmentId={assignment.id} requestId={randomUUID()} employees={people.filter(e=>e.id!==me)} minDate={isoDate(assignment.assigned_at)} today={today}/>}</td></tr>;})}</DataTable>:<div className="surface empty-state"><h3>지급된 장비가 없습니다</h3><p>인계 중인 장비는 아래 영역에서 확인할 수 있습니다.</p></div>}</section>
 <section aria-labelledby="outgoing-assets" className="asset-section"><h2 id="outgoing-assets">인계 확인 대기 중 <span>{outgoing.length}</span></h2>{outgoing.length?outgoing.map(t=><TransferCard key={t.id} transfer={t}/>):<p className="surface muted">상대방의 확인을 기다리는 장비가 없습니다.</p>}</section>
 <section aria-labelledby="incoming-assets" className="asset-section"><h2 id="incoming-assets">받을 장비 <span>{incoming.length}</span></h2>{incoming.length?incoming.map(t=><TransferCard key={t.id} transfer={t} incoming/>):<p className="surface muted">인수 확인할 장비가 없습니다.</p>}</section>
 <section aria-labelledby="past-assets" className="asset-section"><h2 id="past-assets">과거 장비 <span>{past.length}</span></h2>{past.length?<DataTable label="나의 과거 지급 이력" head={['유형 / 모델','S/N','지급 시작','지급 종료','결과']}>{past.map(h=><tr key={h.id}><td>{ASSET_TYPES[h.asset_type]}<br/><strong>{h.asset_model||'—'}</strong></td><td>{h.serial_number}</td><td>{date(h.assigned_at)}</td><td>{date(h.returned_at!)}</td><td>{assignmentResult(h.end_reason)}</td></tr>)}</DataTable>:<p className="surface muted">이전 지급 이력이 없습니다.</p>}</section>
 <Alert title="장비 정보가 실제와 다르면 IT 관리자에게 알려주세요.">본인의 지급 이력과 직접 인계·인수한 기록만 볼 수 있습니다. 인계 취소·보정은 IT 관리자에게 요청해 주세요.</Alert></>;
}
