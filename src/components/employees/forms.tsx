/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원 기본정보와 별도 보호되는 인사정보.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/components/ui/primitives, next/link, @/lib/permissions, react, @/app/actions/employees, @/lib/employees/types.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: EmployeeForm, PrivatePanel, OrganizationForm의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
"use client";
import { Button, FormField, SectionCard } from '@/components/ui/primitives';
import Link from "next/link";
import { ROLES } from "@/lib/permissions";
import { useActionState, useEffect, useState, useTransition } from "react";
import { saveEmployee, saveOrganization, savePrivate, revealPrivate, revealBirth } from "@/app/actions/employees";
import {MoneyInput} from '@/components/ui/money-input';
import {formatMoney} from '@/lib/money';
import { PRIVATE_FIELDS, PRIVATE_LABELS, EMPLOYEE_ROLE_LABELS, type EmployeeProfile, type Organization, type FormState, type PrivateValues } from "@/lib/employees/types";
/** Feedback: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function Feedback({ state }: { state: FormState }) {
  return state.error ? <div role="alert" className="form-error">{state.error}</div> : null;
}
/** Field: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function Field({ label, name, value, type = "text", required = false, state, maxLength = 100, hint }: {
  label: string; name: string; value?: string | null; type?: string; required?: boolean; state: FormState; maxLength?: number; hint?: string;
}) {
  return <FormField name={name} label={label} required={required} hint={hint} error={state.fields?.[name]}>
    <>{name==='salary'?<MoneyInput aria-label={label} name={name} defaultValue={value??''} maxLength={16} aria-invalid={Boolean(state.fields?.[name])}/>:<input aria-label={label} name={name} defaultValue={value || ""} type={type} required={required} maxLength={maxLength} autoComplete={type === "password" ? "new-password" : "off"} aria-invalid={Boolean(state.fields?.[name])} aria-describedby={[hint ? `${name}-hint` : "", state.fields?.[name] ? `${name}-error` : ""].filter(Boolean).join(" ") || undefined} />}</>
  </FormField>;
}
/** PrivateInputs: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function PrivateInputs({ state, editable = false }: { state: FormState; editable?: boolean }) {
  return <div className="field-grid">{PRIVATE_FIELDS.map(name => <div className={name === "emergency_contact" || name === "address" ? "span-two" : ""} key={name}>
    <Field label={PRIVATE_LABELS[name]} name={name} type="password" state={state} maxLength={500} hint={editable ? "비워두면 기존 정보를 유지합니다." : undefined} />
    {editable && <label className="check-label"><input type="checkbox" name={`clear_${name}`} />기존 {PRIVATE_LABELS[name]} 삭제</label>}
  </div>)}</div>;
}
/** EmployeeForm: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function EmployeeForm({ employee, departments, privateAccess, hasBirth }: { employee?: EmployeeProfile; departments: Organization[]; privateAccess: boolean; hasBirth?: boolean }) {
  const [state, action, pending] = useActionState(saveEmployee.bind(null, employee?.id || null), {} as FormState);
  return <form action={action} className="employee-form">
    <input type="hidden" name="version" value={employee?.version || 0} />
    <Feedback state={state} />
    <div className="form-columns"><div className="form-main">
      <SectionCard className="form-section"><div className="section-intro"><h2>01. 기본 인적 사항</h2><p>등록 대상 직원의 인적 사항 및 연락처 정보를 입력합니다.</p></div>
        <div className="field-grid">
          <Field label="이름" name="name" value={employee?.name} required state={state} />
          <Field label="영문명 (선택사항)" name="english_name" value={employee?.english_name} state={state} />
          <Field label="회사 이메일" name="company_email" value={employee?.company_email} type="email" required maxLength={254} state={state} />
          <Field label="휴대폰 번호" name="phone" value={employee?.phone} type="tel" maxLength={30} state={state} />
          <div><Field label="생년월일" name="birth_date" type="date" state={state} hint={hasBirth ? "등록된 정보가 있습니다. 비워두면 유지합니다." : "관리자와 대표만 열람할 수 있습니다."} />
            {hasBirth && employee && <BirthReveal id={employee.id} />}{hasBirth && <label className="check-label"><input type="checkbox" name="clear_birth" />기존 생년월일 삭제</label>}
          </div>
        </div>
      </SectionCard>
      <SectionCard className="form-section"><div className="section-intro"><h2>02. 부서 및 근무 정보</h2><p>사내 조직 배치, 직책 및 근무 정보를 입력합니다.</p></div>
        <div className="field-grid">
          <label className="field"><span>부서</span><select aria-label="부서" name="department_id" defaultValue={employee?.department_id || ""}><option value="">미배정</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>{state.fields?.department_id && <small className="field-error">{state.fields.department_id}</small>}</label>
          <label className="field">직책<select aria-label="직책" name="title" required defaultValue={employee?.title||"매니저"}>{[...new Set(["매니저","팀장","본부장",...(employee?.title?[employee.title]:[])])].map(title=><option key={title} value={title}>{title}</option>)}</select><small>직책 변경은 로그인 권한을 부여하지 않습니다.</small></label>
          <fieldset className="employee-role-field" aria-describedby="roles-hint roles-error" aria-invalid={Boolean(state.fields?.roles)}>
            <legend>역할 (복수 선택) <span className="required">*</span></legend>
            <div className="role-options">{ROLES.map(role => <label className="role-option" key={role}>
              <input className="sr-only" type="checkbox" name="roles" value={role} defaultChecked={(employee?.roles || ["EMPLOYEE"]).includes(role)} />
              <span>{EMPLOYEE_ROLE_LABELS[role]}</span>
            </label>)}</div>
            <small id="roles-hint">직원에게 배정된 역할입니다. 실제 서비스 접근 권한은 별도로 승인됩니다.</small>
            <small className="field-error" id="roles-error">{state.fields?.roles}</small>
          </fieldset>
          <Field label="입사일" name="hire_date" value={employee?.hire_date} required type="date" state={state} />
          <label className="field"><span>근무 상태</span><select aria-label="근무 상태" name="employment_status" defaultValue={employee?.employment_status || "ACTIVE"}><option value="ACTIVE">재직</option><option value="INACTIVE">퇴사</option></select></label>
          <Field label="근무지" name="work_location" value={employee?.work_location} state={state} maxLength={200} />
        </div>
      </SectionCard>
      {!employee && privateAccess && <SectionCard className="form-section sensitive-section"><div className="section-intro"><h2><img src="/figma/LockKeyholeP2.svg" alt="" />03. 민감 정보 관리</h2><p>대표와 지정 관리자만 열람할 수 있습니다. 나중에 입력할 수도 있습니다.</p></div><PrivateInputs state={state} /></SectionCard>}
      {employee && privateAccess && <Link className="button" href={`/admin/employees/${employee.id}/private`}>HR Private 정보 관리</Link>}
    </div><aside className="form-side">
      <SectionCard><h2>프로필</h2><div className="profile-placeholder"><span className="person-avatar large">{employee?.name.slice(0, 1) || "DXT"}</span><p>{employee?.name || "새 직원"}</p></div></SectionCard>
      <SectionCard className="helper-card"><h2>등록 시 유의 사항</h2><p>회사 이메일을 정확히 입력해 주세요.</p><p>직원 프로필과 로그인 계정은 별도로 관리합니다. 프로필을 등록해도 로그인 권한은 부여되지 않습니다.</p><p>퇴사 상태로 변경하면 연결된 계정의 서비스 접근이 제한됩니다.</p></SectionCard>
    </aside></div>
    <footer className="surface form-footer"><p>필수 입력 사항을 확인한 후 저장해 주세요.</p><div className="button-row"><Link className="button" href={employee ? `/admin/employees/${employee.id}` : "/admin/employees"}>취소</Link><Button variant="primary" loading={pending}>{pending ? "저장 중…" : "프로필 저장"}</Button></div></footer>
  </form>;
}
/** PrivatePanel: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function PrivatePanel({ id, version, hasBirth }: { id: string; version: number; hasBirth: boolean }) {
  const [revealed, setRevealed] = useState<{ values: PrivateValues; birth: string } | null>(null);
  const [revealError, setRevealError] = useState("");
  const [editing, setEditing] = useState(false);
  const [reading, startReading] = useTransition();
  const [state, action, pending] = useActionState(savePrivate.bind(null, id), {} as FormState);
  useEffect(() => {
    if (!revealed) return;
    const timer = setTimeout(() => setRevealed(null), 60000);
    const hide = () => { if (document.hidden) setRevealed(null); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", hide); };
  }, [revealed]);
  const reveal = () => startReading(async () => {
    setRevealError("");
    const result = await revealPrivate(id);
    if (result.error) setRevealError(result.error);
    else if (result.values) setRevealed({ values: result.values, birth: result.birth || "" });
  });
  return <>
    <div className="notice privacy-notice"><strong>민감정보</strong><p>이 화면은 대표와 지정 관리자만 접근할 수 있습니다.</p></div>
    <div className="private-columns"><SectionCard className="private-fields"><div className="panel-heading"><h2>개인 / 급여 정보</h2><Button variant="primary"  onClick={() => { setEditing(!editing); setRevealed(null); }}>{editing ? "수정 닫기" : "수정"}</Button></div>
      {editing ? <form action={action} autoComplete="off"><input type="hidden" name="version" value={version} /><Feedback state={state} /><PrivateInputs state={state} editable /><Button variant="primary" loading={pending}>{pending ? "저장 중…" : "민감정보 저장"}</Button></form> : <>
        <dl className="private-list">
          {PRIVATE_FIELDS.slice(0, 1).map(field => <div key={field}><dt>{PRIVATE_LABELS[field]}</dt><dd>{revealed ? revealed.values[field] || "미등록" : version ? "••••••-•••••••" : "미등록"}</dd></div>)}
          <div><dt>생년월일</dt><dd>{revealed ? revealed.birth || "미등록" : hasBirth ? "••••.••.••" : "미등록"}</dd></div>
          {PRIVATE_FIELDS.slice(1).map(field => <div key={field}><dt>{PRIVATE_LABELS[field]}</dt><dd>{revealed ? (field==='salary'?formatMoney(revealed.values[field],"미등록"):revealed.values[field] || "미등록") : version ? "••••••••" : "미등록"}</dd></div>)}
        </dl>
        {revealError && <p role="alert" className="form-error">{revealError}</p>}
        <Button  onClick={revealed ? () => setRevealed(null) : reveal} disabled={reading}>{reading ? "확인 중…" : revealed ? "다시 숨기기" : "민감정보 열람"}</Button>
        <p className="helper-text">열람은 기록되며, 1분 후 또는 다른 탭으로 이동하면 다시 숨겨집니다.</p>
      </>}
    </SectionCard><aside className="form-side"><SectionCard className="helper-card"><h2>접근 권한</h2><dl className="access-policy"><dt>대표</dt><dd>전체 조회</dd><dt>지정 관리자</dt><dd>전체 조회</dd></dl></SectionCard><section className="privacy-note"><h2>보안 저장</h2><p>민감정보는 일반 프로필과 분리하여 암호화해 저장하며, 화면에서는 기본적으로 숨겨집니다.</p></section></aside></div>
  </>;
}
/** OrganizationForm: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function OrganizationForm({ organization, organizations, people = [] }: { organization?: Organization; organizations: Organization[]; people?: {id:string;name:string}[] }) {
  const [state, action, pending] = useActionState(saveOrganization.bind(null, organization?.id || null), {} as FormState);
  return <form action={action} className="surface form-section"><h2>{organization ? "조직 수정" : "조직 등록"}</h2><Feedback state={state} /><input type="hidden" name="version" value={organization?.version || 0} />
    <div className="field-grid"><Field name="name" label="조직명" value={organization?.name} required state={state} /><Field name="type" label="유형 (선택사항)" value={organization?.type} maxLength={50} state={state} />
      <label className="field"><span>상위 조직</span><select aria-label="상위 조직" name="parent_id" defaultValue={organization?.parent_id || ""}><option value="">최상위 조직</option>{organizations.filter(o => o.id !== organization?.id).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
      <label className="field"><span>조직 책임자 (권한과 별도)</span><select aria-label="조직 책임자" name="responsible_employee_id" defaultValue={organization?.responsible_employee_id || ""}><option value="">미확정</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <Field name="responsible_since" label="책임자 적용 시작일" type="date" value={organization?.responsible_since} state={state}/></div>
    <p>책임자와 상하위 관계는 확인된 정보만 입력합니다. 저장해도 로그인·승인 권한은 바뀌지 않습니다.</p>
    <div className="button-row"><Button variant="primary" loading={pending}>{pending ? "저장 중…" : "조직 저장"}</Button>{organization && <Link className="button" href="/organization">취소</Link>}</div>
  </form>;
}

/** BirthReveal: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function BirthReveal({ id }: { id: string }) {
  const [value, setValue] = useState("");
  const [pending, start] = useTransition();
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => setValue(""), 60000);
    const hide = () => { if (document.hidden) setValue(""); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", hide); };
  }, [value]);
  return <div className="birth-reveal"><Button  type="button" loading={pending} onClick={() => value ? setValue("") : start(async () => { const result = await revealBirth(id); setValue(result.value || result.error || ""); })}>{value ? "생년월일 숨기기" : "등록된 생년월일 열람"}</Button>{value && <p role="status">{value}</p>}</div>;
}
