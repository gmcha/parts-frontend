import type { OrderHistory } from "../schemas/order";
import { OrderStatusBadge } from "./OrderStatusBadge";

export function OrderHistoryTimeline({ history }: { history: OrderHistory[] }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium">변경 이력</p>
        <button className="text-xs text-primary hover:underline">전체</button>
      </div>
      <ul className="flex flex-col">
        {history.map((h, idx) => (
          <li key={h.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`mt-1 size-2.5 shrink-0 rounded-full ${
                  idx === 0 ? "bg-primary" : "border-2 border-muted-foreground/30 bg-card"
                }`}
              />
              {idx < history.length - 1 && <span className="w-px flex-1 bg-border" />}
            </div>
            <div className="pb-5">
              <div className="flex items-center gap-2">
                <OrderStatusBadge status={h.status} />
                <span className="text-xs text-muted-foreground">{h.at}</span>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {h.by} · {h.byRole}
              </p>
              <p className="mt-0.5 text-sm">{h.message}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
