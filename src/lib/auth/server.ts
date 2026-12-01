/**
 * [업무 안내 · Issue #67]
 * 로그인 신원과 업무 접근권한: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import "server-only";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authConfig } from "./config";
// React request scope only: never persist a user client in a module/global cache.
export const createAuthClient = cache(async () => {
  const config = authConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, { cookies: {
    getAll: () => cookieStore.getAll(),
    setAll(values) {
      try { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); }
      catch { /* Server Components cannot write cookies. proxy.ts refreshes the session. */ }
    },
  } });
});
