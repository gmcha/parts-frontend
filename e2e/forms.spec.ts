import { expect, test } from "@playwright/test";

// 생성 폼 진입 → 폼 렌더 확인만. 제출 안 함 (백엔드 데이터 오염 방지).
const CREATE_PAGES: { route: string; heading: RegExp }[] = [
  { route: "/items/new", heading: /부품 추가/ },
  { route: "/vendors/new", heading: /공급사 추가/ },
];

test.describe("생성 폼 렌더", () => {
  for (const { route, heading } of CREATE_PAGES) {
    test(`${route} 폼 노출 (제출 안 함)`, async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();
      // 입력 필드 최소 1개 렌더 = 폼 정상 마운트.
      await expect(page.getByRole("textbox").first()).toBeVisible();
    });
  }
});
