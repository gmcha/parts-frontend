import { expect, test as setup } from "@playwright/test";

// 저장 위치 — chromium 프로젝트가 이 파일을 storageState로 재사용.
const authFile = "playwright/.auth/user.json";

/**
 * Keycloak 실로그인 → 세션 쿠키 저장. 1번만 돈다(setup 프로젝트).
 *
 * 흐름: / 진입 → 비로그인 401 → /oauth2/authorization/keycloak 리다이렉트
 *      → Keycloak 로그인 폼 입력 → 게이트웨이 콜백 → 세션 쿠키(localhost:5174) → / 복귀
 */
setup("authenticate via Keycloak", async ({ page }) => {
  const username = process.env.E2E_USERNAME;
  const password = process.env.E2E_PASSWORD;
  if (!username || !password) {
    throw new Error(".env.e2e 에 E2E_USERNAME / E2E_PASSWORD 설정 필요 (.env.e2e.example 참고)");
  }

  await page.goto("/");

  // 커스텀 테마(Hyundai Parts). id는 표준(#username/#password) 유지, 제출 버튼만 다름.
  await page.fill("#username", username);
  await page.fill("#password", password);
  await page.locator('#kc-form-login button[type="submit"]').click();

  // 앱 복귀 + 세션 확립 확인 (사이드바 '대시보드' 링크 노출 = RequireAuth 통과).
  await expect(page.getByRole("link", { name: "대시보드" })).toBeVisible({ timeout: 20_000 });

  await page.context().storageState({ path: authFile });
});
