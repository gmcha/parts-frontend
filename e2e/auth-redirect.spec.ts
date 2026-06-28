import { expect, test } from "@playwright/test";

// 인증 가드 검증 — 저장 세션 비우고 진입하면 Keycloak 로그인으로 튕겨야 함.
test.describe("비로그인 가드", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("비로그인 진입 시 Keycloak 로그인으로 리다이렉트", async ({ page }) => {
    await page.goto("/");
    // RequireAuth/axios 인터셉터 → /oauth2/authorization/keycloak → Keycloak realm.
    await page.waitForURL(/hpe-server\.tail2bc124\.ts\.net\/realms\/pkm-erp/, { timeout: 20_000 });
    await expect(page.locator("#kc-form-login")).toBeVisible();
    // 보호 콘텐츠(대시보드 사이드바) 노출 안 됨.
    await expect(page.getByRole("navigation")).toHaveCount(0);
  });
});
