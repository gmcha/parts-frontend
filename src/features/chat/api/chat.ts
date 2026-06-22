import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { ChatResponse } from "../schemas/chat";
import { chatResponseSchema } from "../schemas/chat";

const CONVERSATION_KEY = "erp-chat-conversation-id";

// 브라우저 세션 고유 대화 식별자 — 멀티턴 메모리를 같은 대화로 잇기 위해 localStorage에 1회 생성·유지한다.
// 서버가 인증 주체 아래로 네임스페이스하므로 위조 위험 없이 하위 세션 라벨 역할만 한다.
function getConversationId(): string {
  try {
    let id = localStorage.getItem(CONVERSATION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(CONVERSATION_KEY, id);
    }
    return id;
  } catch {
    return "session";
  }
}

async function sendChatMessage(message: string): Promise<ChatResponse> {
  const { data } = await api.post("/chat", { message, conversationId: getConversationId() });
  return chatResponseSchema.parse(data);
}

export function useSendChatMessage() {
  return useMutation({
    mutationFn: sendChatMessage,
  });
}
