import {formatMoney} from '@/lib/money';
/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 로그인한 직원의 업무 현황.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/lib/operations/data, @/lib/expenses/types, next/link, react, @/lib/my-page/data, @/components/ui/primitives.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: MyPage의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 로그인한 직원의 업무 현황: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {recentPublishedAnnouncements} from '@/lib/operations/data';
import {STATUS} from '@/lib/expenses/types';
import Link from 'next/link';
import {Suspense} from 'react';
import {myPageData} from '@/lib/my-page/data';
import {PageHeader,SectionCard,SummaryStrip,SummaryCard,Alert,EmptyState,StatusTag} from '@/components/ui/primitives';
const shortcuts=[['/expenses','내 경비','월별 경비 입력과 첨부파일'],['/assets/me','내 장비','현재 장비 · 인계 확인'],['/career','내 커리어','프로젝트 경험 기록'],['/contracts/me','내 계약','계약 확인과 직원 서명'],['/certificates/me','내 증명서','재직증명서 요청과 다운로드'],['/leave','내 휴가','사용 가능한 휴가와 신청 내역']] as const;
/** Count: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function Count({result,label,href}:{result:PromiseSettledResult<number>;label:string;href:string}){return <Link prefetch={false} href={href}><SummaryCard label={label} value={result.status==='fulfilled'?`${result.value}건`:'확인 필요'}/></Link>;}
/** Content: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function Content(){
 let data:Awaited<ReturnType<typeof myPageData>>;
 try{data=await myPageData();}catch{return <Alert tone="error" title="내 정보를 불러오지 못했습니다."><p>잠시 후 다시 시도해 주세요. 계속되면 관리자에게 직원 연결 상태를 확인해 주세요.</p><Link prefetch={false} className="button" href="/me">다시 불러오기</Link></Alert>;}
 if(!data)return <EmptyState><h2>연결된 직원 정보가 없습니다</h2><p>관리자에게 로그인 계정과 직원 정보의 연결을 요청해 주세요.</p></EmptyState>;
 const {profile,department,leave,projects,signatures,pendingCertificates,issuedCertificates,expense,assets}=data;
 const unavailable=[leave,projects,signatures,pendingCertificates,issuedCertificates,expense,assets].some(r=>r.status==='rejected');
 return <>
 <SectionCard className="profile-summary"><span className="person-avatar large" aria-hidden="true">{profile.name.slice(0,1)}</span><div className="profile-meta"><div className="button-row"><h2>{profile.name}</h2><StatusTag status={profile.employment_status}>{profile.employment_status==='ACTIVE'?'재직':'퇴사'}</StatusTag></div><p>{department} · {profile.title}</p><p>{profile.company_email} · 입사 {profile.hire_date}</p></div><Link prefetch={false} className="button" href={`/people/${profile.id}`}>내 기본정보</Link></SectionCard>
 <SummaryStrip label="내 업무 요약"><Link prefetch={false} href="/leave"><SummaryCard label={`${data.today} 사용 가능한 휴가`} value={leave.status==='fulfilled'?`${leave.value.usable}일`:'확인 필요'}/></Link><Count result={projects} label="내 커리어 기록" href="/career"/><Count result={signatures} label="직원 서명 필요" href="/contracts/me"/><Count result={pendingCertificates} label="증명서 처리 중" href="/certificates/me"/><Count result={issuedCertificates} label="발급된 증명서" href="/certificates/me"/><Link prefetch={false} href="/expenses"><SummaryCard label={`${data.today.slice(0,7)} 경비 · ${expense.status==='fulfilled'?(expense.value.status?STATUS[expense.value.status as keyof typeof STATUS]:'미작성'):'확인 필요'}`} value={expense.status==='fulfilled'?`${formatMoney(expense.value.amount)}원`:'확인 필요'}/></Link><Count result={assets} label="현재 보유 장비" href="/assets/me"/></SummaryStrip>
 {leave.status==='fulfilled'&&leave.value.unverified&&<Alert title="사용기간 확인이 필요한 휴가가 있습니다">확인되지 않은 기존 원장 잔액은 사용 가능 일수에 포함하지 않습니다. <Link prefetch={false} href="/leave">휴가 내역 확인</Link></Alert>}
 {unavailable&&<Alert tone="warning">일부 업무 요약을 불러오지 못했습니다. 0건으로 표시하지 않으며 각 업무 화면에서 다시 확인할 수 있습니다. <Link prefetch={false} href="/me">다시 불러오기</Link></Alert>}
 <SectionCard><h2>내 업무 바로가기</h2><div className="my-page-links">{shortcuts.map(([href,label,description])=><Link prefetch={false} key={href} href={href}><strong>{label}</strong><span>{description}</span></Link>)}<Link prefetch={false} href={`/people/${profile.id}?tab=documents`}><strong>내 인사서류</strong><span>본인에게 공개된 서류 확인</span></Link></div></SectionCard>
 </>;
}
/** RecentAnnouncements: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function RecentAnnouncements(){
 let rows:Awaited<ReturnType<typeof recentPublishedAnnouncements>>;
 try{rows=await recentPublishedAnnouncements();}catch{return <Alert tone="warning">공지사항 확인이 필요합니다. <Link prefetch={false} href="/announcements">공지사항에서 다시 확인</Link></Alert>;}
 return rows.length?<ul className="home-announcements">{rows.map(row=><li key={row.id}><Link prefetch={false} href={`/announcements/${row.id}`}>{row.title}</Link><time dateTime={row.published_at}>{new Date(row.published_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</time></li>)}</ul>:<p className="muted">게시된 공지사항이 없습니다.</p>;
}
/** MyPage: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function MyPage(){return <div className="my-page"><PageHeader title="마이페이지" description="내 직원 정보와 지금 처리할 업무를 한곳에서 확인하세요."/><Suspense fallback={<SectionCard aria-busy="true"><p role="status">내 업무를 불러오는 중입니다…</p></SectionCard>}><Content/></Suspense><SectionCard><h2>회사 소식과 업무</h2><Suspense fallback={<p role="status">최근 공지사항을 불러오는 중입니다…</p>}><RecentAnnouncements/></Suspense><div className="my-page-links"><Link prefetch={false} href="/announcements"><strong>공지사항</strong><span>회사 공지 확인</span></Link><Link prefetch={false} href="/family-events"><strong>경조사</strong><span>소식 확인과 내 경조사 등록</span></Link></div></SectionCard></div>;}
