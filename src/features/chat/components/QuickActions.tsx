import { ArrowUpRight, Search } from "lucide-react";

// 웰컴 메시지 아래 자주 쓰는 업무 빠른실행 버튼.
// kind=query: 해당 문구를 사용자 메시지로 챗봇에 전송(MCP 조회로 즉답).
// kind=nav: 해당 페이지로 딥링크 이동(쓰기 작업은 챗봇이 안 하고 기존 인증 페이지로 보낸다).
type QuickAction =
  | { kind: "query"; label: string; prompt: string }
  | { kind: "nav"; label: string; path: string };

// 라벨은 앱 사이드바·페이지 명칭으로 통일(역할 무관 동일, 화면만 역할별로 달라짐). query 먼저, nav 나중.
// 주의: 같은 경로라도 본사=구매(PO)/판매, 지점=구매요청(SO)/출고로 의미가 다름.

// 본사(HQ) — 전사 범위 + 공급사·부품 마스터까지 노출.
const HQ_ACTIONS: QuickAction[] = [
  { kind: "query", label: "부족·품절 재고", prompt: "지금 부족하거나 품절된 재고를 알려줘" },
  { kind: "query", label: "재고 요약", prompt: "전체 재고 현황을 요약해줘" },
  { kind: "nav", label: "재고 관리", path: "/stocks" },
  { kind: "nav", label: "구매 요청 접수", path: "/purchase-orders/new" },
  { kind: "nav", label: "구매 요청 현황", path: "/purchase-orders" },
  { kind: "nav", label: "판매 관리", path: "/sales-orders" },
  { kind: "nav", label: "공급사 마스터", path: "/vendors" },
  { kind: "nav", label: "부품 목록", path: "/items" },
  { kind: "nav", label: "재고 이력", path: "/stock-movements" },
];

// 지점(BRANCH) — 자기 지점 범위(질의는 MCP가 소속으로 자동 스코프). 화면은 지점용(구매 요청=SO, 판매 관리=출고).
const BRANCH_ACTIONS: QuickAction[] = [
  { kind: "query", label: "부족·품절 재고", prompt: "우리 지점의 부족·품절 재고를 알려줘" },
  { kind: "query", label: "재고 요약", prompt: "우리 지점 재고 현황을 요약해줘" },
  { kind: "nav", label: "재고 관리", path: "/stocks" },
  { kind: "nav", label: "구매 요청 접수", path: "/purchase-orders/new" },
  { kind: "nav", label: "구매 요청 현황", path: "/purchase-orders" },
  { kind: "nav", label: "판매 관리", path: "/sales-orders" },
  { kind: "nav", label: "재고 이력", path: "/stock-movements" },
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
  // 질문(query, 돋보기)을 먼저, 바로가기(nav)를 나중에. Array.sort는 안정 정렬이라 같은 종류 내 순서는 보존된다.
  const actions = (isBranch ? BRANCH_ACTIONS : HQ_ACTIONS)
    .slice()
    .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "query" ? -1 : 1));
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
