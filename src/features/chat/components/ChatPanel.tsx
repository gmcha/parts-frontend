import { MessageSquarePlus, Pin, Send, Sparkles, X } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { MarkdownMessage } from "./MarkdownMessage";
import { QuickActions } from "./QuickActions";

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

// 대화 시작 전 미리 띄우는 웰컴 메시지(어시스턴트 말풍선). 저장·전송되지 않는 안내용 정적 텍스트.
const WELCOME_MESSAGE = ["안녕하세요! 현대파츠 ERP 어시스턴트입니다.", "무엇을 도와드릴까요?"].join(
  "\n",
);

// 어시스턴트(상대방) 말풍선 좌상단에 붙는 AI 아바타 — 둥근 프레임에 로고.
function AssistantAvatar() {
  return (
    <div
      aria-hidden="true"
      className="flex size-6 shrink-0 items-center justify-center self-start rounded-full border border-primary/20 bg-primary/10 text-primary"
    >
      <Sparkles className="size-3.5" />
    </div>
  );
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
  /** 소속(지점/본사)에 따라 웰컴 빠른실행 버튼 셋을 분기한다. */
  isBranch: boolean;
  /** 빠른실행(즉답) — 문구를 사용자 메시지로 전송해 챗봇이 바로 답한다. */
  onQuickQuery: (text: string) => void;
  /** 빠른실행(이동) — 해당 페이지로 딥링크 이동. */
  onQuickNavigate: (path: string) => void;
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
  isBranch,
  onQuickQuery,
  onQuickNavigate,
}: ChatPanelProps) {
  // 새 메시지·타이핑 표시가 생기면 최신이 보이도록 목록을 맨 아래로 스크롤한다.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isPending]);

  // 전송(응답 대기)이 끝나면 입력창으로 포커스를 되돌려 바로 다음 메시지를 칠 수 있게 한다.
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const wasPendingRef = useRef(false);
  useEffect(() => {
    if (wasPendingRef.current && !isPending) inputRef.current?.focus();
    wasPendingRef.current = isPending;
  }, [isPending]);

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
        {/* 웰컴 메시지는 대화 맨 위에 항상 표시(메시지 배열 밖이라 저장·전송엔 무관). */}
        <div className="flex justify-start gap-2">
          <AssistantAvatar />
          <div className="max-w-[80%] rounded-lg rounded-tl-none bg-foreground/10 px-3 py-2 text-sm text-foreground">
            <MarkdownMessage text={WELCOME_MESSAGE} />
          </div>
        </div>

        {/* 대화 시작 전에만 자주 쓰는 업무 빠른실행 버튼 노출(소속별 분기). */}
        {messages.length === 0 && (
          <QuickActions isBranch={isBranch} onQuery={onQuickQuery} onNavigate={onQuickNavigate} />
        )}

        {messages.map((message, index) => {
          const isUser = message.role === "user";
          return (
            <div key={index} className="chat-msg-in space-y-2">
              <div className={cn("flex gap-2", isUser ? "justify-end" : "justify-start")}>
                {!isUser && <AssistantAvatar />}
                <div
                  className={cn(
                    "max-w-[80%] rounded-lg px-3 py-2 text-sm",
                    isUser
                      ? "rounded-tr-none bg-primary text-primary-foreground"
                      : "rounded-tl-none bg-foreground/10 text-foreground",
                  )}
                >
                  {isUser ? (
                    <span className="whitespace-pre-wrap">{message.text}</span>
                  ) : (
                    <MarkdownMessage text={message.text} />
                  )}
                </div>
              </div>
              {/* AI(어시스턴트) 답변 아래마다 빠른실행 버튼 노출. */}
              {!isUser && (
                <QuickActions
                  isBranch={isBranch}
                  onQuery={onQuickQuery}
                  onNavigate={onQuickNavigate}
                />
              )}
            </div>
          );
        })}

        {isPending && (
          <div className="chat-msg-in flex justify-start gap-2">
            <AssistantAvatar />
            <div className="rounded-lg rounded-tl-none bg-foreground/10 px-3 py-2">
              <span className="flex gap-1">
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
          ref={inputRef}
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
          onKeyDown={(event) => {
            // Enter 전송 / Shift+Enter 줄바꿈. 한글 등 IME 조합 중 Enter는 전송하지 않는다(조합 확정용)
            // — 안 그러면 전송 직후 조합 확정이 마지막 글자를 빈 입력창에 다시 넣어 잔류한다.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder="메시지를 입력하세요"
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
