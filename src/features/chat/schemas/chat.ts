import { z } from "zod";

export const chatRequestSchema = z.object({
  message: z.string().min(1, "메시지를 입력하세요"),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const chatResponseSchema = z.object({
  reply: z.string(),
});
export type ChatResponse = z.infer<typeof chatResponseSchema>;
