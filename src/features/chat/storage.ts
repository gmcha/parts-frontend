import type { ChatMessage } from "./components/ChatPanel";

// 챗 데이터는 사용자별 키로 분리 저장한다 — 같은 브라우저라도 사용자마다 자기 대화만 보고 잇는다.
// 키 자체가 격리라 로그아웃 시 삭제하거나 owner를 따로 검사할 필요가 없다.
// (위젯 위치/크기 같은 UI 환경설정 "erp-chat-dock"은 사용자 데이터가 아니라 사용자 구분 없이 공유한다.)
const CONVERSATION_PREFIX = "erp-chat-conversation-id:";
const MESSAGES_PREFIX = "erp-chat-messages:";
const MAX_PERSISTED_MESSAGES = 50;

// 사용자별 대화 식별자 — 멀티턴 메모리를 같은 대화로 잇기 위해 1회 생성·유지한다.
// 서버가 이를 다시 인증 주체 아래로 네임스페이스하므로 위조 위험 없는 하위 세션 라벨 역할만 한다.
export function getConversationId(userId: string): string {
  const key = CONVERSATION_PREFIX + userId;
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "session";
  }
}

export function loadMessages(userId: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(MESSAGES_PREFIX + userId);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter(isChatMessage).slice(-MAX_PERSISTED_MESSAGES) : [];
  } catch {
    return [];
  }
}

export function saveMessages(userId: string, items: ChatMessage[]): void {
  try {
    localStorage.setItem(
      MESSAGES_PREFIX + userId,
      JSON.stringify(items.slice(-MAX_PERSISTED_MESSAGES)),
    );
  } catch {
    // 저장 불가(프라이빗 모드 등) — 무시
  }
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const role = (value as { role?: unknown }).role;
  const text = (value as { text?: unknown }).text;
  return (role === "user" || role === "assistant") && typeof text === "string";
}
