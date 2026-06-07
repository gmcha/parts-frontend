import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { ChatResponse } from "../schemas/chat";
import { chatResponseSchema } from "../schemas/chat";

async function sendChatMessage(message: string): Promise<ChatResponse> {
  const { data } = await api.post("/chat", { message });
  return chatResponseSchema.parse(data);
}

export function useSendChatMessage() {
  return useMutation({
    mutationFn: sendChatMessage,
  });
}
