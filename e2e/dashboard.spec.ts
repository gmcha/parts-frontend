import { expect, test } from "@playwright/test";

// 저장된 세션(storageState) 재사용 — 이미 로그인 상태로 시작.
test.describe("대시보드", () => {
  test("진입 시 Keycloak로 안 튕기고 대시보드 렌더", async ({ page }) => {
    await page.goto("/");
    // RequireAuth 통과 → RootLayout. 외부 Keycloak 도메인이 아니라 앱 URL 유지.
    await expect(page).toHaveURL(/localhost:5174/);
    await expect(page.getByRole("link", { name: "대시보드" })).toBeVisible();
  });

  test("사이드바 주요 메뉴 노출", async ({ page }) => {
    await page.goto("/");
    // 사이드바(nav)로 스코프 — 대시보드 본문 챗 퀵액션 칩과 텍스트 중복 방지.
    const nav = page.getByRole("navigation");
    await expect(nav.getByRole("button", { name: "재고 관리" })).toBeVisible();
    await expect(nav.getByRole("button", { name: "구매 관리" })).toBeVisible();
  });

  test("나의 할 일 페이지 이동", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "나의 할 일" }).click();
    await expect(page).toHaveURL(/\/mypage\/todos/);
  });
});
