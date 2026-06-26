import { ChevronRight } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router";

export interface TodoItem {
  requestNo: string;
  branchName: string | null;
  itemSummary: string;
  quantity: number | null;
  waitLabel: string | null;
  isDelayed: boolean;
}

export interface TodoTab {
  key: string;
  label: string;
  count: number;
}

interface Props {
  totalCount: number;
  tabs: TodoTab[];
  activeKey: string;
  onTab: (key: string) => void;
  items: TodoItem[];
  loading?: boolean;
  showBranch?: boolean;
  onItemClick?: (requestNo: string) => void;
  /** 한 번에 보여줄 최대 건수 — 초과분은 잘라내고, 리스트 영역 높이도 이 건수로 고정해 탭 전환 시 높이 점프를 막는다. */
  maxItems?: number;
  /** 주어지면 카드 하단(테두리 안)에 이 경로로 가는 '전체 보기' 링크를 렌더한다. */
  seeAllTo?: string;
}

// 한 행 높이(px·py-3 + text-sm) — 미리보기 영역 최소 높이 계산용(탭 전환 높이 점프 방지).
const ROW_PX = 44;

export function TodoList({
  totalCount,
  tabs,
  activeKey,
  onTab,
  items,
  loading,
  showBranch = true,
  onItemClick,
  maxItems,
  seeAllTo,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  // 탭 전환 시 할 일 목록을 화면 상단으로 올려 아래 항목까지 한 번에 보이게.
  const selectTab = (key: string) => {
    onTab(key);
    // rAF로 리렌더 커밋 후 실행 — smooth 끊김 방지.
    requestAnimationFrame(() =>
      rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
  // maxItems 지정 시 그만큼만 미리보기(대시보드 위젯=5건). 전체는 seeAllTo 링크로.
  const shown = maxItems ? items.slice(0, maxItems) : items;
  return (
    <div ref={rootRef} className="scroll-mt-4 rounded-lg border border-border">
      <div className="flex items-center justify-between px-5 py-4">
        <p className="text-sm font-medium">
          할 일 <span className="ml-1 text-muted-foreground">총 {totalCount}건</span>
        </p>
        <div className="flex gap-1">
          {tabs.map((t) => (
            <Tab key={t.key} active={t.key === activeKey} onClick={() => selectTab(t.key)}>
              {t.label} {t.count}
            </Tab>
          ))}
        </div>
      </div>

      <div
        className="divide-y"
        style={maxItems ? { minHeight: `${maxItems * ROW_PX}px` } : undefined}
      >
        {loading ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : items.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">
            처리할 항목이 없습니다.
          </div>
        ) : (
          shown.map((it) => (
            <button
              key={it.requestNo}
              type="button"
              onClick={() => onItemClick?.(it.requestNo)}
              className="flex w-full items-center gap-3 px-5 py-3 text-left text-sm transition-colors hover:bg-muted/50"
            >
              <span className="w-32 shrink-0 font-medium">{it.requestNo}</span>
              {showBranch && (
                <span className="w-20 shrink-0 text-muted-foreground">{it.branchName ?? "-"}</span>
              )}
              <span className="flex-1 truncate">
                {it.itemSummary}
                {it.quantity != null && (
                  <span className="text-muted-foreground"> · 수량 {it.quantity}</span>
                )}
              </span>
              <span
                className={`shrink-0 text-xs ${it.isDelayed ? "font-medium text-red-600" : "text-muted-foreground"}`}
              >
                {it.waitLabel ?? "-"}
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))
        )}
      </div>
      {seeAllTo && (
        <Link
          to={seeAllTo}
          className="flex items-center justify-center gap-1 border-t border-border py-2.5 text-sm font-medium text-primary transition-colors hover:bg-muted/40"
        >
          할 일 전체 보기
          <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

function Tab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}
