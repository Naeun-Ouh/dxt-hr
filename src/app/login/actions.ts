/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
"use server";
import { redirect } from "next/navigation";
import { createAuthClient } from "@/lib/auth/server";
import { appOrigin } from "@/lib/auth/config";
import { safeReturnPath } from "@/lib/routes";
/** signIn: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function signIn(formData: FormData) {
  const client = await createAuthClient();
  if (!client) redirect("/login?error=unavailable");
  const callback = new URL("/auth/callback", appOrigin());
  callback.searchParams.set("next", safeReturnPath(formData.get("next")));
  const { data, error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
  if (error || !data.url) redirect("/login?error=signin");
  redirect(data.url);
}
/** signOut: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function signOut() {
  const client = await createAuthClient();
  if (client) {
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) redirect("/login?error=signout");
  }
  redirect("/login");
}
