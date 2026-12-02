/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원 기본정보와 별도 보호되는 인사정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 save_employee_with_birthday, save_private_hr, record_private_hr_view, organization, record_birth_view.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: saveEmployee, savePrivate, revealPrivate, saveOrganization, revealBirth의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCapability } from "@/lib/auth/access";
import { can } from "@/lib/permissions";
import { employeeClient, getEmployee, privateRecord, birthRecord } from "@/lib/employees/data";
import { birthInput, employeeInput, isUuid, organizationInput, privateInput, ValidationError, versionFrom } from "@/lib/employees/validation";
import { encryptHr, decryptHr } from "@/lib/employees/crypto-server";
import { emptyPrivate, PRIVATE_FIELDS, type FormState, type PrivateValues } from "@/lib/employees/types";
/** errorState: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function errorState(error: unknown): FormState {
  if (error instanceof ValidationError) return { error: error.message, fields: error.fields };
  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
  if (code === "23505") return { error: "이미 등록된 정보입니다. 이메일 또는 조직명을 확인해 주세요." };
  if (code === "40001") return { error: "다른 사용자가 정보를 변경했습니다. 새로고침 후 다시 시도해 주세요." };
  if (code === "23503" || code === "23514") return { error: "입력한 부서 또는 정보의 형식을 확인해 주세요." };
  // Never return database/crypto error text: it can contain private input or ciphertext.
  return { error: "정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
}
/** saveEmployee: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveEmployee(id: string | null, _previous: FormState, form: FormData): Promise<FormState> {
  const principal = await requireCapability("EMPLOYEE_MANAGE", "/admin/employees");
  if (id && !isUuid(id)) return { error: "직원을 찾을 수 없습니다." };
  const employeeId = id || randomUUID();
  try {
    const profile = employeeInput(form), version = versionFrom(form), birth = birthInput(form);
    if ((!id && version !== 0) || (id && version < 1)) throw new ValidationError({ version: "화면을 새로고침해 주세요." });
    const hasPrivateInput = PRIVATE_FIELDS.some(field => Boolean(form.get(field)));
    if (hasPrivateInput && (!can(principal, "PRIVATE_HR_ACCESS") || id)) return { error: "이 정보는 저장할 수 없습니다." };
    const privateValues = hasPrivateInput ? privateInput(form, emptyPrivate()) : null;
    const { error } = await (await employeeClient()).rpc("save_employee_with_birthday", {
      p_id: employeeId, p_profile: profile, p_expected_version: version,
      p_birth_ciphertext: birth ? encryptHr(birth, `${employeeId}:birth`) : null,
      p_clear_birth: form.get("clear_birth") === "on",
      p_month: birth ? Number(birth.slice(5,7)) : null, p_day: birth ? Number(birth.slice(8,10)) : null,
      p_private_ciphertext: privateValues ? encryptHr(JSON.stringify(privateValues), `${employeeId}:private`) : null,
    });
    if (error) return errorState(error);
  } catch (error) { return errorState(error); }
  revalidatePath("/people"); revalidatePath("/organization"); revalidatePath("/admin/employees", "page");
  revalidatePath(`/admin/employees/${employeeId}`); revalidatePath(`/people/${employeeId}`);
  revalidatePath(`/admin/employees/${employeeId}/edit`); revalidatePath(`/admin/employees/${employeeId}/private`);
  redirect(`/admin/employees/${employeeId}?saved=1`);
}
/** savePrivate: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function savePrivate(id: string, _previous: FormState, form: FormData): Promise<FormState> {
  await requireCapability("PRIVATE_HR_ACCESS", `/admin/employees/${id}/private`);
  await getEmployee(id);
  const record = await privateRecord(id);
  try {
    const version = versionFrom(form);
    if (version !== (record?.version || 0)) return errorState({ code: "40001" });
    const existing = record ? JSON.parse(decryptHr(record.encrypted_payload, `${id}:private`)) as PrivateValues : emptyPrivate();
    const values = privateInput(form, existing);
    const { error } = await (await employeeClient()).rpc("save_private_hr", { p_employee_id: id, p_ciphertext: encryptHr(JSON.stringify(values), `${id}:private`), p_expected_version: version });
    if (error) return errorState(error);
  } catch (error) { return errorState(error); }
  revalidatePath(`/admin/employees/${id}/private`);
  redirect(`/admin/employees/${id}/private?saved=1`);
}
/** revealPrivate: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function revealPrivate(id: string): Promise<{ values?: PrivateValues; birth?: string; error?: string }> {
  await requireCapability("PRIVATE_HR_ACCESS", `/admin/employees/${id}/private`);
  await getEmployee(id);
  try {
    const record = await privateRecord(id), birth = await birthRecord(id);
    const values = record ? JSON.parse(decryptHr(record.encrypted_payload, `${id}:private`)) as PrivateValues : emptyPrivate();
    const date = birth ? decryptHr(birth.birth_date_encrypted, `${id}:birth`) : "";
    const { error } = await (await employeeClient()).rpc("record_private_hr_view", { p_employee_id: id });
    if (error) return { error: "열람 기록을 저장하지 못했습니다. 다시 시도해 주세요." };
    return { values, birth: date };
  } catch { return { error: "민감정보를 열람하지 못했습니다. 관리자에게 문의해 주세요." }; }
}
/** saveOrganization: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function saveOrganization(id: string | null, _previous: FormState, form: FormData): Promise<FormState> {
  await requireCapability("EMPLOYEE_MANAGE", "/organization");
  if (id && !isUuid(id)) return { error: "조직을 찾을 수 없습니다." };
  try {
    const input = organizationInput(form), version = versionFrom(form);
    const client = await employeeClient();
    const { data, error } = id
      ? await client.from("organization").update({ ...input, version: version + 1 }).eq("id", id).eq("version", version).select("id")
      : await client.from("organization").insert({ id: randomUUID(), ...input }).select("id");
    if (error) return errorState(error);
    if (!data?.length) return errorState({ code: "40001" });
  } catch (error) { return errorState(error); }
  revalidatePath("/organization"); revalidatePath("/people"); revalidatePath("/admin/employees");
  redirect("/organization?saved=1");
}

/** revealBirth: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function revealBirth(id: string): Promise<{ value?: string; error?: string }> {
  await requireCapability("EMPLOYEE_MANAGE", `/admin/employees/${id}/edit`);
  await getEmployee(id);
  try {
    const record = await birthRecord(id);
    const value = record ? decryptHr(record.birth_date_encrypted, `${id}:birth`) : "";
    const { error } = await (await employeeClient()).rpc("record_birth_view", { p_employee_id: id });
    if (error) return { error: "열람 기록을 저장하지 못했습니다." };
    return { value: value || "미등록" };
  } catch { return { error: "생년월일을 열람하지 못했습니다." }; }
}

/** 목록의 직책·부서만 변경하며 계정 역할과 민감정보는 전송/수정하지 않는다. */
export async function savePlacement(id:string,_previous:FormState,form:FormData):Promise<FormState>{
 await requireCapability('EMPLOYEE_MANAGE');if(!isUuid(id))return {error:'직원을 확인하세요.'};
 try{const title=String(form.get('title')||''),department=String(form.get('department_id')||'');if(!title||title.length>100||department&&!isUuid(department))return {error:'직책과 소속을 확인하세요.'};
 const {error}=await(await employeeClient()).rpc('update_employee_placement',{p_id:id,p_version:versionFrom(form),p_title:title,p_department:department||null});if(error)return errorState(error);
 revalidatePath('/admin/employees');revalidatePath('/people');revalidatePath('/organization');return {fields:{saved:'true'}};
 }catch(e){return errorState(e);}
}
