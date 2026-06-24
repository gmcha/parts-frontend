import type { SalesOrderHistoryEvent } from "../api/salesOrders";
import { SalesOrderStatusBadge } from "./SalesOrderStatusBadge";

// 우측 변경 이력 패널 — 상세 응답의 상태 전이 타임스탬프에서 파생한 타임라인(최신순).
export function SalesOrderHistory({ history }: { history: SalesOrderHistoryEvent[] }) {
  return (
    <aside className="w-full lg:w-72 lg:shrink-0">
      <p className="mb-3 text-sm font-medium text-muted-foreground">변경 이력</p>
      <div className="rounded-lg border border-border/40 p-4">
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">이력 없음</p>
        ) : (
          <ol className="flex flex-col">
            {history.map((e, idx) => (
              <li key={e.key} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                  {idx < history.length - 1 && <span className="w-px flex-1 bg-border" />}
                </div>
                <div className="flex flex-col gap-0.5 pb-4">
                  <div className="flex items-center gap-2">
                    <SalesOrderStatusBadge status={e.status} />
                    <span className="text-sm font-medium">{e.label}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{e.at}</span>
                  {(e.actorName || e.actorBy) && (
                    <span className="text-xs text-foreground/80">
                      {e.actorName ?? "—"}
                      {e.actorBy && ` (${e.actorBy})`}
                    </span>
                  )}
                  {e.note && <span className="text-xs text-destructive">{e.note}</span>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}
