import { MessageCircle, Pin, Send, X } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { useSendChatMessage } from "../api/chat";
import { MarkdownMessage } from "./MarkdownMessage";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

// 채팅 창 기본 크기(w-80 / h-[28rem])와 드래그로 줄일 수 있는 하한
const DEFAULT_WIDTH = 320;
const DEFAULT_HEIGHT = 448;
const MIN_WIDTH = 300;
const MIN_HEIGHT = 360;
const SIZE_STORAGE_KEY = "erp-chat-window-size";
const PIN_STORAGE_KEY = "erp-chat-window-pinned";
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

interface ChatSize {
  width: number;
  height: number;
}

// 저장된 크기를 읽되 현재 화면을 벗어나지 않게 클램프 — 없거나 깨졌으면 기본값
function loadSize(): ChatSize {
  try {
    const raw = localStorage.getItem(SIZE_STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<ChatSize>;
      return {
        width: clamp(Number(saved.width) || DEFAULT_WIDTH, MIN_WIDTH, window.innerWidth - 48),
        height: clamp(Number(saved.height) || DEFAULT_HEIGHT, MIN_HEIGHT, window.innerHeight - 48),
      };
    }
  } catch {
    // 파싱 실패·localStorage 비활성 — 기본값으로 진행
  }
  return { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT };
}

function saveSize(size: ChatSize) {
  try {
    localStorage.setItem(SIZE_STORAGE_KEY, JSON.stringify(size));
  } catch {
    // 프라이빗 모드 등 저장 불가 — 무시
  }
}

function loadPinned(): boolean {
  try {
    return localStorage.getItem(PIN_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function savePinned(pinned: boolean) {
  try {
    localStorage.setItem(PIN_STORAGE_KEY, String(pinned));
  } catch {
    // 저장 불가 — 무시
  }
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const { mutate, isPending } = useSendChatMessage();
  const [size, setSize] = useState<ChatSize>(loadSize);
  const [isPinned, setIsPinned] = useState(loadPinned);
  const panelRef = useRef<HTMLDivElement>(null);

  const togglePinned = () => {
    const next = !isPinned;
    setIsPinned(next);
    savePinned(next);
  };

  // 고정(pin)이 아닐 때만 채팅 창 바깥을 누르면 닫는다. 핸들·리사이즈는 패널의 자식이라 contains로 제외된다.
  useEffect(() => {
    if (!isOpen || isPinned) return;
    const handleOutsidePointer = (event: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => document.removeEventListener("pointerdown", handleOutsidePointer);
  }, [isOpen, isPinned]);

  // 우하단 고정이라 위·왼쪽·좌상단 모서리를 끌면 그만큼 창이 커진다(화면 밖으로는 못 나감).
  const startResize = (event: ReactPointerEvent<HTMLDivElement>, axis: "x" | "y" | "xy") => {
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = size.width;
    const startHeight = size.height;
    const maxWidth = window.innerWidth - 48;
    const maxHeight = window.innerHeight - 48;
    let next: ChatSize = { width: startWidth, height: startHeight };

    const handleMove = (moveEvent: PointerEvent) => {
      next = {
        width:
          axis === "y"
            ? startWidth
            : clamp(startWidth - (moveEvent.clientX - startX), MIN_WIDTH, maxWidth),
        height:
          axis === "x"
            ? startHeight
            : clamp(startHeight - (moveEvent.clientY - startY), MIN_HEIGHT, maxHeight),
      };
      setSize(next);
    };
    const stopResize = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", stopResize);
      document.body.style.userSelect = "";
      saveSize(next); // 드래그 끝에 한 번만 저장(이동 중 매번 쓰지 않음)
    };
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", stopResize);
  };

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
        ref={panelRef}
        style={{ width: size.width, height: size.height }}
        className={cn(
          "fixed bottom-6 right-6 flex flex-col rounded-lg border border-border/40 bg-card shadow-xl",
          // transform·opacity만 애니메이션 — width/height에 transition이 걸리면 드래그가 끊겨 보임
          "origin-bottom-right transition-[transform,opacity] duration-200",
          isOpen ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0",
        )}
      >
        {/* 리사이즈 핸들 — 위(높이)·왼쪽(너비)·좌상단(둘 다)을 끌어 조절 */}
        <div
          onPointerDown={(event) => startResize(event, "y")}
          className="absolute inset-x-3 -top-1 h-2 cursor-ns-resize"
        />
        <div
          onPointerDown={(event) => startResize(event, "x")}
          className="absolute inset-y-3 -left-1 w-2 cursor-ew-resize"
        />
        <div
          onPointerDown={(event) => startResize(event, "xy")}
          className="group absolute -left-1 -top-1 z-10 flex size-7 cursor-nwse-resize items-start justify-start p-1.5"
        >
          {/* 좌상단 grip — 직선 없이 매끄러운 호 하나. 평소도 보이고 마우스 올리면 진해진다 */}
          <svg
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="size-full text-muted-foreground/70 transition-colors group-hover:text-foreground"
          >
            <path
              d="M2 11 Q2 2 11 2"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="font-medium">ERP 어시스턴트</span>
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={togglePinned}
              aria-pressed={isPinned}
              aria-label={isPinned ? "고정 해제" : "창 고정"}
              title={isPinned ? "고정 해제" : "고정 — 바깥을 눌러도 닫히지 않음"}
            >
              <Pin
                className={cn(
                  "size-4 transition-colors",
                  isPinned ? "fill-current text-primary" : "text-muted-foreground",
                )}
              />
            </Button>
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
