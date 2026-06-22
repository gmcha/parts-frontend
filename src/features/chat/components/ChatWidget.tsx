import { MessageCircle, Send, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { useSendChatMessage } from "../api/chat";
import { MarkdownMessage } from "./MarkdownMessage";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const { mutate, isPending } = useSendChatMessage();

  const handleSend = () => {
    const text = input.trim();
    if (!text || isPending) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    mutate(text, {
      onSuccess: (res) => setMessages((prev) => [...prev, { role: "assistant", text: res.reply }]),
      onError: () =>
        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: "오류가 발생했습니다. 잠시 후 다시 시도해주세요." },
        ]),
    });
  };

  return (
    <>
      {/* 플로팅 버튼 — 닫혀 있을 때 표시 */}
      <Button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 size-14 rounded-full shadow-lg transition-all duration-200",
          isOpen ? "pointer-events-none scale-0 opacity-0" : "scale-100 opacity-100",
        )}
        aria-label="챗봇 열기"
      >
        <MessageCircle className="size-6" />
      </Button>

      {/* 챗 창 — 우하단에서 펼쳐짐 */}
      <div
        className={cn(
          "fixed bottom-6 right-6 flex h-[28rem] w-80 flex-col rounded-lg border border-border/40 bg-card shadow-xl",
          "origin-bottom-right transition-all duration-200",
          isOpen ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0",
        )}
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="font-medium">ERP 어시스턴트</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsOpen(false)}
            aria-label="챗봇 닫기"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
          {messages.length === 0 && (
            <p className="text-sm text-muted-foreground">무엇을 도와드릴까요?</p>
          )}

          {messages.map((message, index) => {
            const isUser = message.role === "user";
            return (
              <div key={index} className={cn("flex", isUser ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "relative max-w-[80%] rounded-lg px-3 py-2 text-sm",
                    isUser ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                  )}
                >
                  {/* 말풍선 꼬리 — 좌측 말풍선은 좌상단, 우측은 우상단 */}
                  <span
                    className={cn(
                      "absolute top-1.5 size-2 rotate-45",
                      isUser ? "-right-0.5 bg-primary" : "-left-0.5 bg-muted",
                    )}
                  />
                  {/* 사용자 입력은 평문, 어시스턴트 응답은 markdown(표·굵게·목록) 렌더 */}
                  {isUser ? (
                    <span className="relative whitespace-pre-wrap">{message.text}</span>
                  ) : (
                    <MarkdownMessage text={message.text} />
                  )}
                </div>
              </div>
            );
          })}

          {/* 답변 대기 — typing indicator */}
          {isPending && (
            <div className="flex justify-start">
              <div className="relative rounded-lg bg-muted px-3 py-2">
                <span className="absolute -left-0.5 top-1.5 size-2 rotate-45 bg-muted" />
                <span className="relative flex gap-1">
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 border-t p-3">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleSend();
            }}
            placeholder="메시지를 입력하세요"
            disabled={isPending}
          />
          <Button type="button" size="icon" onClick={handleSend} disabled={isPending}>
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </>
  );
}
