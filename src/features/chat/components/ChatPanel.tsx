import { MessageSquarePlus, Pin, Send, X } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { MarkdownMessage } from "./MarkdownMessage";

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  input: string;
  isPending: boolean;
  /** 오버레이 모드(코너·플로팅)에서만 핀 버튼을 노출한다. */
  showPin: boolean;
  pinned: boolean;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onClose: () => void;
  onTogglePin: () => void;
  /** 새 대화 — 로컬 transcript 비우기 + 서버 대화 메모리 clear(같은 conversationId 재사용). */
  onNewChat: () => void;
  /** 헤더(상단)를 끌면 어느 모드에서든 들려서 이동·도킹이 시작된다. */
  onHeaderPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
}

/**
 * 채팅 내용 셸 — 헤더(드래그 핸들)·메시지·입력만 담당한다. 위치·크기·모드는 ChatDockLayout이 관장하므로
 * 이 컴포넌트는 상태가 없다(메시지·입력도 호스트에서 내려받아 모드 전환 시 유지된다).
 */
export function ChatPanel({
  messages,
  input,
  isPending,
  showPin,
  pinned,
  onInputChange,
  onSend,
  onClose,
  onTogglePin,
  onNewChat,
  onHeaderPointerDown,
}: ChatPanelProps) {
  // 새 메시지·타이핑 표시가 생기면 최신이 보이도록 목록을 맨 아래로 스크롤한다.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isPending]);

  return (
    <div className="flex size-full flex-col">
      <div
        onPointerDown={onHeaderPointerDown}
        className="flex shrink-0 cursor-grab items-center justify-between border-b px-4 py-3 active:cursor-grabbing"
      >
        <span className="font-medium">ERP 어시스턴트</span>
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onNewChat}
            aria-label="새 대화"
            title="새 대화 (대화 기록 비우기)"
          >
            <MessageSquarePlus className="size-4 text-muted-foreground" />
          </Button>
          {showPin && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onTogglePin}
              aria-pressed={pinned}
              aria-label={pinned ? "고정 해제" : "창 고정"}
              title={pinned ? "고정 해제" : "고정 — 바깥을 눌러도 닫히지 않음"}
            >
              <Pin
                className={cn(
                  "size-4 transition-colors",
                  pinned ? "fill-current text-primary" : "text-muted-foreground",
                )}
              />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="챗봇 닫기"
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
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
                <span
                  className={cn(
                    "absolute top-1.5 size-2 rotate-45",
                    isUser ? "-right-0.5 bg-primary" : "-left-0.5 bg-muted",
                  )}
                />
                {isUser ? (
                  <span className="relative whitespace-pre-wrap">{message.text}</span>
                ) : (
                  <MarkdownMessage text={message.text} />
                )}
              </div>
            </div>
          );
        })}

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

      <div className="flex shrink-0 items-end gap-2 border-t p-3">
        <Textarea
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
          onKeyDown={(event) => {
            // Enter 전송 / Shift+Enter 줄바꿈
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder="메시지를 입력하세요"
          disabled={isPending}
          rows={1}
          className="max-h-32 min-h-9 py-2"
        />
        <Button type="button" size="icon" onClick={onSend} disabled={isPending}>
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}
