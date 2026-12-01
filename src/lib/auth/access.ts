/**
 * [업무 안내 · Issue #67]
 * 로그인 신원과 업무 접근권한: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { can, parseMembership, type Capability } from "../permissions";
import { createAuthClient } from "./server";
import { safeReturnPath } from "../routes";
export const currentPrincipal = cache(async () => {
  const client = await createAuthClient();
  if (!client) return null;
  // Validate with Auth; never trust session/user_metadata role claims.
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  const { data, error: membershipError } = await client.from("app_memberships")
    .select("display_name,status,roles,capabilities").eq("user_id", user.id).maybeSingle();
  if (membershipError) return null;
  const principal = parseMembership(user.id, data);
  if (!principal) return null;
  // Domain employment status revokes access independently of auth membership.
  const { data: active, error: accessError } = await client.rpc("has_app_capability", { requested: "EMPLOYEE_ACCESS" });
  return !accessError && active === true ? principal : null;
});
/** requireCapability: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function requireCapability(capability: Capability, returnPath = "/") {
  const principal = await currentPrincipal();
  if (!principal) redirect(`/login?next=${encodeURIComponent(safeReturnPath(returnPath))}`);
  if (!can(principal, capability)) notFound();
  return principal;
}

// Read-only identity reuse within one RSC request. API/actions still reauthorize on invocation.
export const currentEmployeeId = cache(async () => {
 await requireCapability("EMPLOYEE_ACCESS");
 const client=await createAuthClient();
 if(!client)throw new Error("Employee service unavailable");
 const {data,error}=await client.rpc("current_employee_id");
 if(error)throw new Error("Employee link unavailable");
 return data as string|null;
});
