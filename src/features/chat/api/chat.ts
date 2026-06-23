import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { ChatResponse } from "../schemas/chat";
import { chatResponseSchema } from "../schemas/chat";

async function sendChatMessage(params: {
  message: string;
  conversationId: string;
}): Promise<ChatResponse> {
  const { data } = await api.post("/chat", params);
  return chatResponseSchema.parse(data);
}

export function useSendChatMessage() {
  return useMutation({
    mutationFn: sendChatMessage,
  });
}

// "새 대화" — 같은 conversationId의 서버 대화 메모리를 비운다(id 재사용 → dangling 누적 없음).
export async function resetConversation(conversationId: string): Promise<void> {
  await api.delete("/chat/history", { params: { conversationId } });
}
