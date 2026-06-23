import { ChevronRight } from "lucide-react";

export interface TodoItem {
  requestNo: string;
  branchName: string | null;
  itemSummary: string;
  quantity: number | null;
  waitLabel: string | null;
  isDelayed: boolean;
}

interface Props {
  totalCount: number;
  pendingCount: number;
  delayedCount: number;
  tab: "PENDING_APPROVAL" | "DELAYED_ARRIVAL";
  onTab: (tab: "PENDING_APPROVAL" | "DELAYED_ARRIVAL") => void;
  items: TodoItem[];
  loading?: boolean;
  showBranch?: boolean;
}

export function TodoList({
  totalCount,
  pendingCount,
  delayedCount,
  tab,
  onTab,
  items,
  loading,
  showBranch = true,
}: Props) {
  return (
    <div className="rounded-lg border border-border/40">
      <div className="flex items-center justify-between px-5 py-4">
        <p className="text-sm font-medium">
          할 일 <span className="ml-1 text-muted-foreground">총 {totalCount}건</span>
        </p>
        <div className="flex gap-1">
          <Tab active={tab === "PENDING_APPROVAL"} onClick={() => onTab("PENDING_APPROVAL")}>
            지점 구매 승인 {pendingCount}
          </Tab>
          <Tab active={tab === "DELAYED_ARRIVAL"} onClick={() => onTab("DELAYED_ARRIVAL")}>
            입고 대기 {delayedCount}
          </Tab>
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
            <div key={it.requestNo} className="flex items-center gap-3 px-5 py-3 text-sm">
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
            </div>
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
