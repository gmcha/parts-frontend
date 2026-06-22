import { MessageCircle } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useSendChatMessage } from "../api/chat";
import { type ChatMessage, ChatPanel } from "./ChatPanel";

type Side = "left" | "right" | "top" | "bottom";
type Mode = "corner" | "floating" | Side;

interface Size {
  width: number;
  height: number;
}
interface Point {
  x: number;
  y: number;
}

const FLOAT_MIN = { width: 300, height: 360 };
const DOCK_MIN = { width: 280, height: 220 };
const DEFAULT_FLOAT_SIZE: Size = { width: 360, height: 480 };
const DEFAULT_DOCK_SIZE: Size = { width: 380, height: 320 };
const SNAP_RATIO = 0.3; // 가장자리에서 이 비율 안쪽까지 끌면 그 변에 스냅(가운데는 플로팅).
const DRAG_THRESHOLD = 4; // 이만큼 움직여야 드래그로 인정(클릭은 모드 변경 없음).
const STORAGE_KEY = "erp-chat-dock";
const MESSAGES_KEY = "erp-chat-messages";
const MAX_PERSISTED_MESSAGES = 50;

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const role = (value as { role?: unknown }).role;
  const text = (value as { text?: unknown }).text;
  return (role === "user" || role === "assistant") && typeof text === "string";
}

// 새로고침해도 지난 대화를 보여주기 위해 transcript를 localStorage에 보관(최근 N개). AiChat 메모리와 짝.
function loadMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter(isChatMessage).slice(-MAX_PERSISTED_MESSAGES) : [];
  } catch {
    return [];
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const isDockedMode = (mode: Mode): mode is Side =>
  mode === "left" || mode === "right" || mode === "top" || mode === "bottom";

interface Persisted {
  open: boolean;
  mode: Mode;
  floatSize: Size;
  dockSize: Size;
  floatPos: Point | null;
  pinned: boolean;
}

function loadPersisted(): Persisted {
  const fallback: Persisted = {
    open: false,
    mode: "corner",
    floatSize: DEFAULT_FLOAT_SIZE,
    dockSize: DEFAULT_DOCK_SIZE,
    floatPos: null,
    pinned: false,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    return {
      open: parsed.open ?? false,
      mode: parsed.mode ?? fallback.mode,
      floatSize: parsed.floatSize ?? fallback.floatSize,
      dockSize: parsed.dockSize ?? fallback.dockSize,
      floatPos: parsed.floatPos ?? null,
      pinned: parsed.pinned ?? false,
    };
  } catch {
    return fallback;
  }
}

/**
 * 채팅 위젯의 위치/모드를 관장하는 레이아웃 호스트. children(=라우트 Outlet)을 메인 카드로 감싼다.
 *
 * 모드 3가지(전환은 헤더 드래그로 통일):
 * - corner(기본): 우하단 고정 작은 창. 좌상단 모서리로 확장. 핀·X.
 * - floating: 자유 위치. 우하단 모서리로 리사이즈. 핀·X.
 * - docked(left/right/top/bottom): 메인 옆에 붙어 차지. 구분선 리사이즈. X.
 *
 * 어느 모드든 헤더(상단)를 끌면 들려서 커서를 따라가고, 가장자리 근처면 그 변에 스냅(도킹), 가운데면 플로팅.
 * 메인 옆 dock 영역의 크기를 transition으로 0↔dockSize 애니메이션해, 도킹/해제 시 메인이 부드럽게 reflow된다.
 */
export function ChatDockLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(() => loadPersisted().open);
  const [mode, setMode] = useState<Mode>(() => loadPersisted().mode);
  const [floatSize, setFloatSize] = useState<Size>(() => loadPersisted().floatSize);
  const [dockSize, setDockSize] = useState<Size>(() => loadPersisted().dockSize);
  const [floatPos, setFloatPos] = useState<Point | null>(() => loadPersisted().floatPos);
  const [pinned, setPinned] = useState(() => loadPersisted().pinned);
  const [dragZone, setDragZone] = useState<Side | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  // dock 영역이 0으로 접힐 때도 마지막 변의 축(가로/세로)으로 애니메이션하기 위해 방향을 기억한다.
  const [orientSide, setOrientSide] = useState<Side>(() => {
    const m = loadPersisted().mode;
    return isDockedMode(m) ? m : "right";
  });

  const areaRef = useRef<HTMLDivElement>(null);
  const chatBoxRef = useRef<HTMLDivElement>(null);
  const dragZoneRef = useRef<Side | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);
  const [input, setInput] = useState("");
  const { mutate, isPending } = useSendChatMessage();

  // transcript 영속 — 최근 N개만 저장(localStorage 비대화 방지).
  useEffect(() => {
    try {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages.slice(-MAX_PERSISTED_MESSAGES)));
    } catch {
      // 저장 불가(프라이빗 모드 등) — 무시
    }
  }, [messages]);

  const overlayMode = mode === "corner" || mode === "floating";

  // mode·크기·위치·핀을 저장한다(대화 내용 제외).
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        // 도킹 상태로 열려 있을 때만 open을 저장 — 새로고침 후 도킹 유지(코너·플로팅 오버레이는 복원 안 함).
        JSON.stringify({
          open: open && isDockedMode(mode),
          mode,
          floatSize,
          dockSize,
          floatPos,
          pinned,
        }),
      );
    } catch {
      // 저장 불가(프라이빗 모드 등) — 무시
    }
  }, [open, mode, floatSize, dockSize, floatPos, pinned]);

  // 오버레이 모드 + 미고정일 때만 바깥 클릭으로 닫는다(도킹 상태는 레이아웃이라 닫지 않음).
  useEffect(() => {
    if (!open || !overlayMode || pinned || isDragging) return;
    const handleOutside = (event: PointerEvent) => {
      if (chatBoxRef.current && !chatBoxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open, overlayMode, pinned, isDragging]);

  // ESC — X 버튼과 동일: 창을 닫고 모드를 코너로 리셋(다시 열면 코너부터).
  useEffect(() => {
    if (!open || isDragging) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      setMode("corner");
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, isDragging]);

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

  // X 버튼 / ESC — 창을 닫고 모드를 코너로 리셋한다(다시 열면 코너부터 시작).
  const handleClose = () => {
    setOpen(false);
    setMode("corner");
  };

  const showDocked = open && isDockedMode(mode) && !isDragging;
  const effectiveSide: Side | null = showDocked ? mode : isDragging ? dragZone : null;

  // 헤더 드래그 — 어느 모드든. 임계값을 넘으면 들려서 커서를 따라가고, 가장자리 근처면 스냅 미리보기.
  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return; // 헤더 버튼은 드래그 아님
    if (!areaRef.current || !chatBoxRef.current) return;
    const areaRect = areaRef.current.getBoundingClientRect();
    const boxRect = chatBoxRef.current.getBoundingClientRect();
    const grabX = clamp(event.clientX - boxRect.left, 0, floatSize.width);
    const grabY = clamp(event.clientY - boxRect.top, 0, floatSize.height);
    const originX = event.clientX;
    const originY = event.clientY;
    let dragging = false;

    const move = (moveEvent: PointerEvent) => {
      if (!dragging) {
        if (
          Math.abs(moveEvent.clientX - originX) <= DRAG_THRESHOLD &&
          Math.abs(moveEvent.clientY - originY) <= DRAG_THRESHOLD
        ) {
          return; // 아직 클릭 — 드래그 아님
        }
        dragging = true;
        dragZoneRef.current = null;
        setDragZone(null);
        setIsDragging(true);
        document.body.style.userSelect = "none";
      }
      const px = moveEvent.clientX - areaRect.left;
      const py = moveEvent.clientY - areaRect.top;
      setFloatPos({
        x: clamp(px - grabX, 0, Math.max(0, areaRect.width - floatSize.width)),
        y: clamp(py - grabY, 0, Math.max(0, areaRect.height - floatSize.height)),
      });
      const bandX = areaRect.width * SNAP_RATIO;
      const bandY = areaRect.height * SNAP_RATIO;
      const dl = px;
      const dr = areaRect.width - px;
      const dt = py;
      const db = areaRect.height - py;
      const nearest = Math.min(dl, dr, dt, db);
      let zone: Side | null = null;
      if (nearest === dl && dl <= bandX) zone = "left";
      else if (nearest === dr && dr <= bandX) zone = "right";
      else if (nearest === dt && dt <= bandY) zone = "top";
      else if (nearest === db && db <= bandY) zone = "bottom";
      dragZoneRef.current = zone;
      setDragZone(zone);
      if (zone) setOrientSide(zone); // 접힘 애니메이션 축 기억
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      if (!dragging) return; // 단순 클릭 — 모드 변경 없음
      document.body.style.userSelect = "";
      setIsDragging(false);
      setDragZone(null);
      setMode(dragZoneRef.current ?? "floating"); // 가장자리 → 도킹, 가운데 → 플로팅
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  // 도킹 구분선 드래그 — 도킹된 변에 맞춰 부호를 정해 채팅 크기를 조절한다.
  const startSplitterDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const horizontal = mode === "left" || mode === "right";
    const startX = event.clientX;
    const startY = event.clientY;
    const startW = dockSize.width;
    const startH = dockSize.height;
    const areaRect = areaRef.current?.getBoundingClientRect();
    document.body.style.userSelect = "none";

    const move = (moveEvent: PointerEvent) => {
      if (horizontal) {
        const delta = (mode === "left" ? 1 : -1) * (moveEvent.clientX - startX);
        const max = areaRect ? areaRect.width - DOCK_MIN.width - 16 : 1200;
        setDockSize((size) => ({ ...size, width: clamp(startW + delta, DOCK_MIN.width, max) }));
      } else {
        const delta = (mode === "top" ? 1 : -1) * (moveEvent.clientY - startY);
        const max = areaRect ? areaRect.height - DOCK_MIN.height - 16 : 800;
        setDockSize((size) => ({ ...size, height: clamp(startH + delta, DOCK_MIN.height, max) }));
      }
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      document.body.style.userSelect = "";
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  // 오버레이 모서리 리사이즈. anchor=tl: 코너(우하단 고정, 좌상단으로). anchor=br: 플로팅(좌상단 고정, 우하단으로).
  const startResize = (
    event: ReactPointerEvent<HTMLDivElement>,
    axis: "x" | "y" | "xy",
    anchor: "tl" | "br",
  ) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const startW = floatSize.width;
    const startH = floatSize.height;
    const areaRect = areaRef.current?.getBoundingClientRect();
    const sign = anchor === "tl" ? -1 : 1;
    const maxW = areaRect
      ? anchor === "tl"
        ? areaRect.width - 16
        : areaRect.width - (floatPos?.x ?? 0) - 8
      : 1200;
    const maxH = areaRect
      ? anchor === "tl"
        ? areaRect.height - 16
        : areaRect.height - (floatPos?.y ?? 0) - 8
      : 800;
    document.body.style.userSelect = "none";

    const move = (moveEvent: PointerEvent) => {
      setFloatSize({
        width:
          axis === "y"
            ? startW
            : clamp(startW + sign * (moveEvent.clientX - startX), FLOAT_MIN.width, maxW),
        height:
          axis === "x"
            ? startH
            : clamp(startH + sign * (moveEvent.clientY - startY), FLOAT_MIN.height, maxH),
      });
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      document.body.style.userSelect = "";
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const chatPanel = (
    <ChatPanel
      messages={messages}
      input={input}
      isPending={isPending}
      showPin={overlayMode}
      pinned={pinned}
      onInputChange={setInput}
      onSend={handleSend}
      onClose={handleClose}
      onTogglePin={() => setPinned((prev) => !prev)}
      onHeaderPointerDown={startDrag}
    />
  );

  // 코너 — 우하단 고정, 좌상단 모서리로 확장. 열고 닫힘은 scale/opacity로 부드럽게.
  const cornerChat = (
    <div
      ref={chatBoxRef}
      className={cn(
        "absolute bottom-2 right-2 z-40 flex flex-col overflow-hidden rounded-xl border border-border/40 bg-card shadow-xl",
        "origin-bottom-right transition-[transform,opacity] duration-200",
        open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0",
      )}
      style={{ width: floatSize.width, height: floatSize.height }}
    >
      {chatPanel}
      <div
        onPointerDown={(event) => startResize(event, "y", "tl")}
        className="absolute inset-x-3 -top-1 h-2 cursor-ns-resize"
      />
      <div
        onPointerDown={(event) => startResize(event, "x", "tl")}
        className="absolute inset-y-3 -left-1 w-2 cursor-ew-resize"
      />
      <div
        onPointerDown={(event) => startResize(event, "xy", "tl")}
        className="group absolute -left-1 -top-1 z-10 flex size-7 cursor-nwse-resize items-start justify-start p-1.5"
      >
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
    </div>
  );

  // 플로팅 — 자유 위치(floatPos), 우하단 모서리로 리사이즈.
  const floatingChat = (
    <div
      ref={chatBoxRef}
      className={cn(
        "absolute z-40 flex flex-col overflow-hidden rounded-xl border border-border/40 bg-card shadow-xl",
        "transition-opacity duration-200",
        open ? "opacity-100" : "pointer-events-none opacity-0",
      )}
      style={{
        left: floatPos?.x ?? 16,
        top: floatPos?.y ?? 16,
        width: floatSize.width,
        height: floatSize.height,
      }}
    >
      {chatPanel}
      <div
        onPointerDown={(event) => startResize(event, "x", "br")}
        className="absolute inset-y-3 -right-1 w-2 cursor-ew-resize"
      />
      <div
        onPointerDown={(event) => startResize(event, "y", "br")}
        className="absolute inset-x-3 -bottom-1 h-2 cursor-ns-resize"
      />
      <div
        onPointerDown={(event) => startResize(event, "xy", "br")}
        className="group absolute -bottom-1 -right-1 z-10 flex size-7 cursor-nwse-resize items-end justify-end p-1.5"
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="size-full text-muted-foreground/70 transition-colors group-hover:text-foreground"
        >
          <path
            d="M14 5 Q14 14 5 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );

  // 드래그 중 — 커서를 따라가는 반투명 창(어느 모드에서 시작했든 동일).
  const dragChat = (
    <div
      className="pointer-events-none absolute z-40 flex flex-col overflow-hidden rounded-xl border border-border/40 bg-card opacity-90 shadow-2xl"
      style={{
        left: floatPos?.x ?? 16,
        top: floatPos?.y ?? 16,
        width: floatSize.width,
        height: floatSize.height,
      }}
    >
      {chatPanel}
    </div>
  );

  const regionRow = orientSide === "left" || orientSide === "right";
  const regionFirst = orientSide === "left" || orientSide === "top";
  const regionSize = effectiveSide ? (regionRow ? dockSize.width : dockSize.height) : 0;
  const dockIsRow = mode === "left" || mode === "right";

  const zones: { side: Side; style: Record<string, number> }[] = [
    { side: "left", style: { left: 0, top: 0, bottom: 0, width: dockSize.width } },
    { side: "right", style: { right: 0, top: 0, bottom: 0, width: dockSize.width } },
    { side: "top", style: { left: 0, right: 0, top: 0, height: dockSize.height } },
    { side: "bottom", style: { left: 0, right: 0, bottom: 0, height: dockSize.height } },
  ];

  return (
    <div
      ref={areaRef}
      className={cn(
        "relative flex min-w-0 flex-1",
        regionRow ? "flex-row" : "flex-col",
        effectiveSide ? "gap-4" : "gap-0",
      )}
    >
      {/* dock 영역 — 항상 존재하고 크기만 transition. flex 연속 reflow로 메인이 부드럽게 줄고 늘어난다. */}
      <div
        ref={showDocked ? chatBoxRef : undefined}
        className={cn(
          "shrink-0 overflow-hidden transition-[width,height] duration-200 ease-out",
          showDocked && "rounded-xl border border-border/40 bg-card/55 backdrop-blur-xl",
        )}
        style={{
          ...(regionRow ? { width: regionSize } : { height: regionSize }),
          order: regionFirst ? 0 : 2,
        }}
      >
        {showDocked && chatPanel}
      </div>

      {showDocked && (
        <div
          onPointerDown={startSplitterDrag}
          className={cn(
            "shrink-0 self-stretch rounded-full bg-border/40 transition-colors hover:bg-primary/40",
            dockIsRow ? "w-1.5 cursor-col-resize" : "h-1.5 cursor-row-resize",
          )}
          style={{ order: 1 }}
        />
      )}

      <main
        className="min-w-0 flex-1 overflow-y-auto rounded-xl border border-border/40 bg-card/55 p-8 backdrop-blur-xl"
        style={{ order: regionFirst ? 2 : 0 }}
      >
        {children}
      </main>

      {/* 드래그 중 4개 스냅 영역(점선). 호버 중인 변만 강조. */}
      {isDragging &&
        zones.map((zone) => (
          <div
            key={zone.side}
            className={cn(
              "pointer-events-none absolute z-30 rounded-xl border-2 border-dashed transition-colors duration-150 animate-in fade-in-0",
              dragZone === zone.side ? "border-primary bg-primary/15" : "border-border/50",
            )}
            style={zone.style}
          />
        ))}

      {isDragging && dragChat}
      {!isDragging && mode === "corner" && cornerChat}
      {!isDragging && mode === "floating" && floatingChat}

      {!open && (
        <Button
          type="button"
          onClick={() => {
            if (isDockedMode(mode)) setOrientSide(mode); // 저장된 도킹으로 열 때 접힘 방향 맞춤
            setOpen(true);
          }}
          aria-label="챗봇 열기"
          className="fixed bottom-6 right-6 z-40 size-14 rounded-full shadow-lg"
        >
          <MessageCircle className="size-6" />
        </Button>
      )}
    </div>
  );
}
