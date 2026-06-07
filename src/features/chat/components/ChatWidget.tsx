import { MessageCircle, Send, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { useSendChatMessage } from "../api/chat";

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

  if (!isOpen) {
    return (
      <Button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 size-14 rounded-full shadow-lg"
        aria-label="챗봇 열기"
      >
        <MessageCircle className="size-6" />
      </Button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 flex h-[28rem] w-80 flex-col rounded-xl border bg-card shadow-xl">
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

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">무엇을 도와드릴까요?</p>
        )}
        {messages.map((message, index) => (
          <div
            key={index}
            className={cn(
              "max-w-[80%] rounded-lg px-3 py-2 text-sm",
              message.role === "user"
                ? "ml-auto bg-primary text-primary-foreground"
                : "bg-muted text-foreground",
            )}
          >
            {message.text}
          </div>
        ))}
        {isPending && <p className="text-sm text-muted-foreground">답변 생성 중…</p>}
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
  );
}
