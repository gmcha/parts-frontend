import { ChevronRight } from "lucide-react";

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
}

export function TodoList({
  totalCount,
  tabs,
  activeKey,
  onTab,
  items,
  loading,
  showBranch = true,
  onItemClick,
}: Props) {
  return (
    <div className="rounded-lg border border-border/40">
      <div className="flex items-center justify-between px-5 py-4">
        <p className="text-sm font-medium">
          할 일 <span className="ml-1 text-muted-foreground">총 {totalCount}건</span>
        </p>
        <div className="flex gap-1">
          {tabs.map((t) => (
            <Tab key={t.key} active={t.key === activeKey} onClick={() => onTab(t.key)}>
              {t.label} {t.count}
            </Tab>
          ))}
        </div>
      </div>

      <div className="divide-y">
        {loading ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : items.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">
            처리할 항목이 없습니다.
          </div>
        ) : (
          items.map((it) => (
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
