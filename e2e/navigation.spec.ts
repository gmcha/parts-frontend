import { expect, test } from "@playwright/test";

// 각 주요 라우트 직접 진입 → 고유 h1(heading) 노출 확인. 저장 세션(ADMIN) 재사용.
// heading 롤이라 사이드바 nav 라벨(button/link)과 충돌 안 함.
const PAGES: { route: string; heading: RegExp }[] = [
  { route: "/stocks", heading: /재고 관리/ },
  { route: "/warehouses", heading: /창고 목록/ },
  { route: "/items", heading: /부품 목록/ },
  { route: "/vendors", heading: /공급사 목록/ },
  { route: "/users", heading: /사용자 목록/ },
  { route: "/mypage/todos", heading: /나의 할 일/ },
  { route: "/mypage/activities", heading: /나의 작업 이력/ },
  // 역할 분기 페이지 — ADMIN 뷰. 제목 변동 가능성 있어 느슨하게.
  { route: "/purchase-orders", heading: /구매/ },
  { route: "/sales-orders", heading: /판매|출고|주문/ },
];

test.describe("페이지 스모크 (직접 진입)", () => {
  for (const { route, heading } of PAGES) {
    test(`${route} 진입 시 제목 노출`, async ({ page }) => {
      await page.goto(route);
      // Keycloak로 안 튕김 (앱 URL 유지).
      await expect(page).toHaveURL(new RegExp(route.replace("/", "\\/")));
      await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();
    });
  }
});

test.describe("사이드바 네비게이션", () => {
  test("재고 관리 아코디언 → 재고 목록 이동", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation");
    await nav.getByRole("button", { name: "재고 관리" }).click();
    await nav.getByRole("link", { name: "재고 목록" }).click();
    await expect(page).toHaveURL(/\/stocks/);
    await expect(page.getByRole("heading", { name: /재고 관리/ }).first()).toBeVisible();
  });
});
