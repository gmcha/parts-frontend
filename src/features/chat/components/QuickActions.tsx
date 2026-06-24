import { ArrowUpRight, Search } from "lucide-react";

// 웰컴 메시지 아래 자주 쓰는 업무 빠른실행 버튼.
// kind=query: 해당 문구를 사용자 메시지로 챗봇에 전송(MCP 조회로 즉답).
// kind=nav: 해당 페이지로 딥링크 이동(쓰기 작업은 챗봇이 안 하고 기존 인증 페이지로 보낸다).
type QuickAction =
  | { kind: "query"; label: string; prompt: string }
  | { kind: "nav"; label: string; path: string };

// 본사(HQ) — 구매·공급사·전사 재고 중심.
const HQ_ACTIONS: QuickAction[] = [
  { kind: "query", label: "부족·품절 재고", prompt: "지금 부족하거나 품절된 재고를 알려줘" },
  { kind: "query", label: "재고 현황 요약", prompt: "전체 재고 현황을 요약해줘" },
  { kind: "nav", label: "발주 등록", path: "/purchase-orders/new" },
  { kind: "nav", label: "공급사", path: "/vendors" },
];

// 지점(BRANCH) — 자기 지점 재고·현장 중심(질의는 MCP가 소속으로 자동 스코프).
const BRANCH_ACTIONS: QuickAction[] = [
  { kind: "query", label: "우리 지점 부족 재고", prompt: "우리 지점의 부족·품절 재고를 알려줘" },
  { kind: "query", label: "우리 지점 재고", prompt: "우리 지점 재고 현황을 요약해줘" },
  { kind: "nav", label: "입출고 이력", path: "/stock-movements" },
  { kind: "nav", label: "판매 주문", path: "/sales-orders" },
];

interface QuickActionsProps {
  /** 소속에 따라 버튼 셋 분기(지점/본사). */
  isBranch: boolean;
  /** 즉답 — 문구를 사용자 메시지로 전송. */
  onQuery: (text: string) => void;
  /** 이동 — 페이지 경로로 딥링크. */
  onNavigate: (path: string) => void;
}

export function QuickActions({ isBranch, onQuery, onNavigate }: QuickActionsProps) {
  const actions = isBranch ? BRANCH_ACTIONS : HQ_ACTIONS;
  return (
    <div className="flex flex-wrap gap-1.5 pl-8">
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          onClick={() =>
            action.kind === "query" ? onQuery(action.prompt) : onNavigate(action.path)
          }
          className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background px-2.5 py-1 text-xs text-foreground/80 transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-foreground"
        >
          {action.kind === "query" ? (
            <Search className="size-3 text-muted-foreground" />
          ) : (
            <ArrowUpRight className="size-3 text-muted-foreground" />
          )}
          {action.label}
        </button>
      ))}
    </div>
  );
}
