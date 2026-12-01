/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/components/ui/primitives, next/link, @/lib/contracts/seals, @/lib/contracts/types, ./seal-form.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: SealScreen의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import Link from 'next/link';
import {companySeals} from '@/lib/contracts/seals';
import {seoulTime} from '@/lib/contracts/types';
import {SealForm} from './seal-form';
/** SealScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function SealScreen(){
 const seals=await companySeals(),active=seals.find(s=>s.active);
 return <div className="contracts-workspace"><PageHeader title={<>회사 직인 관리</>} description={<>회사 서명에 사용할 직인을 안전하게 관리합니다.</>}><Link className="text-link" href="/admin/contracts">← 근로계약 관리</Link></PageHeader>
 <div className="seal-layout"><SectionCard className="contract-panel"><div className="contract-section-heading"><h2>현재 사용 중인 직인</h2><span className={`contract-badge ${active?'contract-COMPLETED':''}`}>{active?'사용 중':'미등록'}</span></div>
 <div className="seal-preview">{active?<><img src={`/api/contracts/seals/${active.id}`} width={160} height={160} alt="현재 활성 회사 직인"/></>:<span>등록된 직인이 없습니다</span>}</div>
 {active?<dl className="contract-facts"><div><dt>회사명</dt><dd>{active.company_name}</dd></div><div><dt>대표자명</dt><dd>{active.representative_name}</dd></div><div><dt>업로드</dt><dd>{seoulTime(active.uploaded_at)}</dd></div></dl>:<p className="contract-muted">직인 없이도 직원 서명과 회사 서명, PDF 보관을 이용할 수 있습니다.</p>}
 <div className="contract-assurance"><strong>원본은 관리자와 대표에게만 공개</strong><p>직원은 본인의 완료 PDF에서만 직인을 확인합니다. 직인을 교체해도 기존 계약 문서는 바뀌지 않습니다.</p></div></SectionCard><SealForm key={active?.id||'none'} active={active}/></div>
 <SectionCard className="contract-panel"><h2>직인 등록 이력</h2><div className="table-scroll"><table className="employee-table"><thead><tr><th>회사 / 대표자</th><th>등록 시각 (서울)</th><th>상태</th><th>업로더</th></tr></thead><tbody>{seals.map(s=><tr key={s.id}><td>{s.company_name}<small className="contract-email">{s.representative_name}</small></td><td>{seoulTime(s.uploaded_at)}</td><td>{s.active?'사용 중':'이전 직인 · 보존'}</td><td className="contract-actor">{s.uploaded_by}</td></tr>)}</tbody></table></div>{!seals.length&&<p className="table-empty">직인 등록 이력이 없습니다.</p>}</SectionCard></div>;
}
