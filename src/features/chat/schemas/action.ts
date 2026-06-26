import { z } from "zod";

// 챗봇이 응답에 심는 구조화 액션. A(reply 내 ```action 블록)·B(응답 actions[] 필드) 공용 스키마 —
// 출처가 바뀌어도 이 모양은 고정한다(A→B 전환 시 실행기·폼이 그대로 재사용되도록).
export const chatActionSchema = z.object({
  type: z.literal("navigate"),
  path: z.string(),
  label: z.string().optional(),
  // 폼이 해석하는 미리채움 데이터(실행기엔 불투명 — 폼별로 키가 다르다).
  prefill: z.record(z.string(), z.unknown()).optional(),
});
export type ChatAction = z.infer<typeof chatActionSchema>;

// LLM이 임의 경로로 못 보내게 하는 allowlist(쓰기 핸드오프 안전장치). 쿼리·해시는 떼고 pathname만 판정한다.
// 정확 허용 — 생성폼(create-prefill) + 목록(filter-nav, ?status= 등 필터는 쿼리스트링으로).
const ALLOWED_EXACT = new Set<string>([
  // 생성폼
  "/purchase-orders/new",
  "/sales-orders/new",
  "/items/new",
  "/warehouses/new",
  "/users/new",
  "/vendors/new",
  "/purchase-orders/replenish",
  // 목록
  "/purchase-orders",
  "/sales-orders",
  "/stocks",
  "/stock-movements",
  "/vendors",
  "/items",
  "/warehouses",
  "/users",
  // MY(개인) — 나의 할 일(쿼리 없음)·작업 이력(필터는 ?category=&q=&from=&to=)
  "/mypage/todos",
  "/mypage/activities",
  // 지점 관리 — 소속 작업 이력(지점/본사 매니저·관리자, ?from=&to=). 접근 통제는 RequireManager 가드가 담당.
  "/branch-activities",
]);

// 상세(detail-nav) 패턴 — id/code 단일 세그먼트만. 수정(/edit 등 2세그먼트 이상)은 일부러 제외.
const ALLOWED_PATTERNS: RegExp[] = [
  /^\/purchase-orders\/[^/]+$/, // /purchase-orders/:id (발주 상세)
  /^\/purchase-orders\/requests\/[^/]+$/, // /purchase-orders/requests/:soNumber (지점 구매요청 상세)
  /^\/sales-orders\/[^/]+$/, // /sales-orders/:soNumber
  /^\/vendors\/[^/]+$/, // /vendors/:vendorCode
  /^\/warehouses\/[^/]+$/, // /warehouses/:code
];

export function isAllowedActionPath(path: string): boolean {
  const pathname = path.split(/[?#]/)[0];
  // 경로 세그먼트의 퍼센트 인코딩(%2f=슬래시 등)은 거부 — 단일 세그먼트 패턴([^/]+)을 우회한 다중 세그먼트 주입 차단.
  // 쿼리스트링은 위에서 떼어냈으므로 한글 필터값(?category=%EC...) 인코딩에는 영향 없다.
  if (pathname.includes("%")) return false;
  return ALLOWED_EXACT.has(pathname) || ALLOWED_PATTERNS.some((re) => re.test(pathname));
}

// 폼이 prefill을 읽는 react-router navigation state 키.
export const CHAT_PREFILL_STATE_KEY = "chatPrefill";

// reply에서 떼어낸 JSON을 검증된 액션으로. 실패하면 null(깨진 액션은 조용히 무시 — raw 노출 안 함).
export function parseChatAction(json: string): ChatAction | null {
  try {
    return chatActionSchema.parse(JSON.parse(json));
  } catch {
    return null;
  }
}
