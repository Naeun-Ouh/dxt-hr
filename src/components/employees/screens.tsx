/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원 기본정보와 별도 보호되는 인사정보.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 current_employee_id, employee.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: Status, EmployeeList, EmployeeEditor, EmployeeDetail, HrPrivateScreen, OrganizationScreen의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {PlacementCells} from './placement';
import {EmployeeAssets} from '@/components/assets/employee-panel';
import {hrDocuments} from '@/lib/hr-documents/data';
import {HrDocumentsPanel} from '@/components/hr-documents/panel';
import { DisclosurePanel } from '@/components/ui/workspace';
import { CompactTabs, Button, FilterBar, PageHeader, SectionCard, StatusTag } from '@/components/ui/primitives';
import { EmployeeContractTab } from "../contracts/screens";
import { employeeClient } from "@/lib/employees/data";
import { canViewEmployeeCareer } from "@/lib/projects/data";
import { EmployeeProjectTab } from "../projects/employee-tab";
import Link from "next/link";
import { notFound } from "next/navigation";
import { can, type Principal } from "@/lib/permissions";
import { employeeDirectory, organizations, getEmployee, birthRecord, privateRecord, type SearchParams } from "@/lib/employees/data";
import { EMPLOYEE_ROLE_LABELS, type Employee, type Organization } from "@/lib/employees/types";
import { EmployeeForm, OrganizationForm, PrivatePanel } from "./forms";
/** Status: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function Status({ status }: { status: Employee["employment_status"] }) {
  return <StatusTag status={status}>{status === "ACTIVE" ? "재직" : "퇴사"}</StatusTag>;
}
/** Person: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function Person({ person }: { person: Employee }) {
  return <span className="person-cell"><span className="person-avatar">{person.name.slice(0, 1)}</span><span><strong>{person.name}</strong><small>{person.company_email}</small></span></span>;
}
/** EmployeeList: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function EmployeeList({ admin, query }: { admin: boolean; query: SearchParams }) {
  const [{ employees, filters, count, pageSize }, departments] = await Promise.all([employeeDirectory(query), organizations()]);
  const base = admin ? "/admin/employees" : "/people";
  const pageLink = (page: number) => `${base}?${new URLSearchParams({ q: filters.q, department: filters.department, status: filters.status, page: String(page) })}`;
  return <>
    <PageHeader title={<>{admin ? "직원 관리" : "직원"}</>} description={<>{admin ? "사내 전체 임직원의 프로필, 직책 및 근무 상태를 관리합니다." : "함께 일하는 동료와 조직 정보를 확인하세요."}</>} actions={<>{admin && <Link className="button primary" href="/admin/employees/new">+ 직원 등록</Link>}</>}></PageHeader>
    <FilterBar action={base}>
      <label><span className="sr-only">부서 필터</span><select aria-label="부서 필터" name="department" defaultValue={filters.department}><option value="">전체 부서</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      <label><span className="sr-only">근무 상태 필터</span><select aria-label="근무 상태 필터" name="status" defaultValue={filters.status}><option value="ACTIVE">재직 상태: 재직</option><option value="INACTIVE">재직 상태: 퇴사</option><option value="ALL">재직 상태: 전체</option></select></label>
      <label className="directory-search"><img src="/figma/SearchP2.svg" alt="" /><span className="sr-only">이름 또는 이메일</span><input name="q" defaultValue={filters.q} placeholder="이름 또는 이메일로 검색…" maxLength={100} /></label><Button>검색</Button>
    </FilterBar>
    <section className="employee-table-container"><div className="table-scroll"><table className="employee-table"><caption className="sr-only">직원 목록</caption><thead><tr><th>이름 / 이메일</th><th>부서</th><th>직책</th><th>근무 상태</th><th>입사일</th><th>근무지</th><th>빠른 보기</th>{admin && <th>관리</th>}</tr></thead>
      <tbody>{employees.map(person => <tr key={person.id}><td><Link href={`${base}/${person.id}`}><Person person={person} /></Link></td>{admin?<PlacementCells key={`${person.id}-${person.version}`} person={person} departments={departments}/>:<><td>{departments.find(d => d.id === person.department_id)?.name || "미배정"}</td><td>{person.title}</td></>}<td><Status status={person.employment_status} /></td><td>{person.hire_date.replaceAll("-", ".")}</td><td>{person.work_location || "—"}</td><td><DisclosurePanel label="빠른 보기" title={`${person.name} · 직원 정보`} drawer><dl className="profile-facts"><div><dt>회사 이메일</dt><dd>{person.company_email}</dd></div><div><dt>부서 / 직책</dt><dd>{departments.find(d=>d.id===person.department_id)?.name || "미배정"} · {person.title}</dd></div><div><dt>입사일</dt><dd>{person.hire_date}</dd></div></dl><Link className="button" href={`${base}/${person.id}`}>전체 프로필</Link></DisclosurePanel></td>{admin && <td><Link className="table-edit" href={`${base}/${person.id}/edit`} aria-label={`${person.name} 수정`}>수정</Link></td>}</tr>)}</tbody>
    </table></div>{!employees.length && <div className="table-empty"><h2>{count ? "이 페이지에 직원이 없습니다" : "조건에 맞는 직원이 없습니다"}</h2><p>검색 조건을 변경하거나 직원을 등록해 주세요.</p><Link href={base} className="text-link">검색 초기화</Link></div>}
      <footer className="table-footer"><p>검색 결과: {employees.length ? `${(filters.page - 1) * pageSize + 1}–${(filters.page - 1) * pageSize + employees.length}` : "0"} / 전체 {count}명 직원</p><nav className="pagination" aria-label="직원 목록 페이지">
        {filters.page > 1 && <Link href={pageLink(filters.page - 1)} aria-label="이전 페이지"><img src="/figma/ChevronLeftP2.svg" alt="" /></Link>}
        <span aria-current="page">{filters.page}</span>
        {filters.page * pageSize < count && <Link href={pageLink(filters.page + 1)} aria-label="다음 페이지"><img src="/figma/ChevronRight1P2.svg" alt="" /></Link>}
      </nav></footer>
    </section>
  </>;
}
/** EmployeeEditor: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function EmployeeEditor({ id, principal }: { id?: string; principal: Principal }) {
  const [departments, employee, birth] = await Promise.all([organizations(), id ? getEmployee(id) : undefined, id ? birthRecord(id) : undefined]);
  return <><PageHeader title={<>{employee ? "직원 프로필 수정" : "신규 직원 프로필 생성"}</>} description={<>사내 정보 및 운영 관리를 위한 임직원 프로필을 {employee ? "수정" : "등록"}합니다.</>}></PageHeader><EmployeeForm key={id || "new"} employee={employee} departments={departments} privateAccess={can(principal, "PRIVATE_HR_ACCESS")} hasBirth={Boolean(birth)} /></>;
}
/** EmployeeDetail: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function EmployeeDetail({ id, admin, principal, query }: { id: string; admin: boolean; principal: Principal; query: SearchParams }) {
  const [employee, departments] = await Promise.all([getEmployee(id), organizations()]);
  const careerVisible = await canViewEmployeeCareer(id);
  const projectsVisible=can(principal,"PROJECT_MANAGE");
  if((query.tab==='projects'&&!projectsVisible)||(query.tab==='career'&&!careerVisible))notFound();
  const ownId=(await (await employeeClient()).rpc("current_employee_id")).data;
  const assetsVisible=ownId===id||can(principal,"ASSET_MANAGE");
  if(query.tab==='assets'&&!assetsVisible)notFound();
  const privateVisible=can(principal,"PRIVATE_HR_ACCESS"), documentsVisible=privateVisible||ownId===id;
  if((query.tab==='private'&&!privateVisible)||(query.tab==='documents'&&!documentsVisible))notFound();
  const docs=query.tab==='documents'?await hrDocuments(id,query.history==='1'):null;
  const privateData=query.tab==='private'?await privateRecord(id):null;
  const privateBirth=query.tab==='private'?await birthRecord(id):null;
  const contractsVisible = can(principal,"EMPLOYMENT_CONTRACT_MANAGE") || (await (await employeeClient()).rpc("current_employee_id")).data === id;
  if(query.tab === "contracts" && !contractsVisible)notFound();
  const tab = ["projects", "career", "assets", "contracts", "private", "documents"].includes(String(query.tab)) ? String(query.tab) : "profile";
  const base = `${admin ? "/admin/employees" : "/people"}/${id}`;
  return <>
    {query.saved === "1" && <p role="status" className="success-notice">프로필이 저장되었습니다.</p>}
    <SectionCard className="profile-summary"><span className="person-avatar large">{employee.name.slice(0, 1)}</span><div className="profile-meta"><div className="button-row"><h1>{employee.name}</h1><Status status={employee.employment_status} /></div><p>{employee.company_email}<span>｜</span>{departments.find(d => d.id === employee.department_id)?.name || "미배정"}<span>｜</span>{employee.title}<span>｜</span>입사 {employee.hire_date}</p></div>{admin && <Link className="button" href={`${base}/edit`}>프로필 수정</Link>}</SectionCard>
    {ownId===id && <Link href="/certificates/me" className="button">재직증명서 발급 요청 / 내역</Link>}
    <CompactTabs label="직원 상세 탭">{[["profile", "기본정보"], ["private", "인사정보"], ["documents", "인사서류"], ["projects", "프로젝트"], ["career", "커리어"], ["assets", "장비"], ["contracts", "근로계약"]].filter(([key]) => (key !== "projects" || projectsVisible) && (key !== "assets" || assetsVisible) && (key !== "private" || privateVisible) && (key !== "documents" || documentsVisible) && (key !== "contracts" || contractsVisible) && (key !== "career" || careerVisible)).map(([key, label]) => <Link key={key} href={`${base}?tab=${key}`} aria-current={tab === key ? "page" : undefined}>{label}</Link>)}</CompactTabs>
    {tab === 'documents' && docs ? <HrDocumentsPanel employeeId={id} documents={docs.documents} manage={docs.manage} history={query.history==='1'} base={base}/> : tab === 'private' ? <SectionCard><h2>인사정보</h2><p>대표와 지정 관리자만 열람할 수 있습니다.</p><PrivatePanel key={`${id}-${privateData?.version||0}`} id={id} version={privateData?.version||0} hasBirth={Boolean(privateBirth)}/></SectionCard> : tab === "contracts" ? <EmployeeContractTab id={id} principal={principal}/> : tab === "profile" ? <SectionCard><h2>기본 / 근무 정보</h2><dl className="profile-facts">{[["역할", employee.roles.map(role => EMPLOYEE_ROLE_LABELS[role]).join(" · ")], ["이름", employee.name], ["영문명", employee.english_name], ["회사 이메일", employee.company_email], ["휴대폰 번호", employee.phone], ["부서", departments.find(d => d.id === employee.department_id)?.name], ["직책", employee.title], ["입사일", employee.hire_date], ["근무지", employee.work_location]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl></SectionCard> : tab === "projects" || tab === "career" ? <EmployeeProjectTab id={id} career={tab === "career"}/> : <EmployeeAssets employeeId={id}/>}
  </>;
}
/** HrPrivateScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function HrPrivateScreen({ id, query }: { id: string; query: SearchParams }) {
  const [employee, record, birth] = await Promise.all([getEmployee(id), privateRecord(id), birthRecord(id)]);
  return <><PageHeader title={<>{employee.name} · HR Private</>} description={<>민감 인사정보는 대표와 지정 관리자만 열람할 수 있습니다.</>}></PageHeader><Link className="text-link" href={`/admin/employees/${id}`}>직원 프로필로 돌아가기</Link>{query.saved === "1" && <p role="status" className="success-notice">민감정보가 저장되었습니다.</p>}<PrivatePanel key={`${id}-${record?.version || 0}`} id={id} version={record?.version || 0} hasBirth={Boolean(birth)} /></>;
}
/** OrganizationTree: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function OrganizationTree({ rows, parent, admin, trail = [] }: { rows: Organization[]; parent: string | null; admin: boolean; trail?: string[] }) {
  return <ul className="organization-tree">{rows.filter(o => o.parent_id === parent && !trail.includes(o.id)).map(o => <li key={o.id}><div><strong>{o.name}</strong><span>{o.type || ""}</span><Link className="text-link" href={`/people?department=${o.id}`}>직원 보기</Link>{admin && <Link className="text-link" href={`/organization?edit=${o.id}`}>수정</Link>}</div><OrganizationTree rows={rows} parent={o.id} admin={admin} trail={[...trail, o.id]} /></li>)}</ul>;
}
/** OrganizationScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function OrganizationScreen({ principal, query }: { principal: Principal; query: SearchParams }) {
  const rows = await organizations(), admin = can(principal, "EMPLOYEE_MANAGE");
  const peopleResult = admin ? await (await employeeClient()).from("employee").select("id,name").order("name") : null;
  if (peopleResult?.error) throw new Error("조직 책임자 목록을 불러오지 못했습니다.");
  const people = peopleResult?.data || [];
  const editing = typeof query.edit === "string" ? rows.find(o => o.id === query.edit) : undefined;
  if (query.edit && (!admin || !editing)) notFound();
  return <><PageHeader title={<>조직도</>} description={<>디엑스티의 조직과 소속 직원을 확인하세요.</>}></PageHeader>{query.saved === "1" && <p role="status" className="success-notice">조직이 저장되었습니다.</p>}<SectionCard><h2>조직 구성</h2>{rows.length ? <OrganizationTree rows={rows} parent={null} admin={admin} /> : <p className="table-empty">등록된 조직이 없습니다.</p>}</SectionCard>{admin && <OrganizationForm key={editing?.id || "new"} organization={editing} organizations={rows} people={people} />}</>;
}
