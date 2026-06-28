import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";

// E2E 전용 환경변수 (테스트 계정). .env.e2e 는 gitignore — 커밋 금지.
dotenv.config({ path: ".env.e2e" });

const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:5174";

export default defineConfig({
  testDir: "./e2e",
  // 테스트 파일 간 병렬. CI에서는 실패 시 1회 재시도.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "html",
  use: {
    baseURL: BASE_URL,
    // 실패 케이스만 흔적 남김 — 디버깅용.
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    // 1) Keycloak 실로그인 → 세션 쿠키를 playwright/.auth/user.json 에 저장.
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    // 2) 저장된 세션 재사용 — 테스트마다 로그인 안 함 (빠름).
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "playwright/.auth/user.json",
      },
      dependencies: ["setup"],
    },
  ],
  // dev 서버 자동 기동 (이미 떠 있으면 재사용). /api 프록시가 백엔드로 붙는다.
  webServer: {
    command: "npm run dev",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
