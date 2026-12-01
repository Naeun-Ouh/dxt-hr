/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e", testMatch: "*.spec.ts", fullyParallel: false, workers: 1,
  use: { baseURL: "http://localhost:3100", viewport: { width: 1440, height: 1308 },
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }, trace: "retain-on-failure" },
  webServer: [
    { command: "node --import tsx tests/e2e/mock-supabase.ts", url: "http://localhost:54329/health", reuseExistingServer: false },
    { command: "npm run start -- --port 3100", url: "http://localhost:3100/login", reuseExistingServer: false,
      env: { GMAIL_CLIENT_ID: "", GMAIL_CLIENT_SECRET: "", GMAIL_REFRESH_TOKEN: "", GMAIL_SENDER: "", SUPABASE_SERVICE_ROLE_KEY: "test-operations-service", CRON_SECRET: "test-cron-secret-at-least-32-characters-long", NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54329", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-publishable-key", APP_ORIGIN: "http://localhost:3100", VAULT_ENCRYPTION_ACTIVE_KEY: "test", VAULT_ENCRYPTION_KEYS: JSON.stringify({ test: Buffer.alloc(32, 7).toString("base64") }), HR_ENCRYPTION_ACTIVE_KEY: "test", HR_ENCRYPTION_KEYS: JSON.stringify({ test: Buffer.alloc(32, 7).toString("base64") }) } },
  ],
});
