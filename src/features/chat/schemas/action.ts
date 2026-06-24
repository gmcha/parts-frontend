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

// LLM이 임의 경로로 못 보내게 하는 allowlist(쓰기 핸드오프 안전장치). 여기 없는 path는 무시한다.
const ALLOWED_PATHS = [
  "/purchase-orders/new",
  "/sales-orders/new",
  "/stocks",
  "/stock-movements",
  "/vendors",
] as const;

export function isAllowedActionPath(path: string): boolean {
  return (ALLOWED_PATHS as readonly string[]).includes(path);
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
