import { ArrowRight } from "lucide-react";

import type { RecentPo } from "../schemas/vendor";
import { PoStatusBadge } from "./PoStatusBadge";

export function RecentPoList({ data }: { data: RecentPo[] }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium">최근 PO</p>
        <button className="flex items-center gap-1 text-xs text-primary hover:underline">
          전체 PO
          <ArrowRight className="size-3" />
        </button>
      </div>
      <ul className="flex flex-col divide-y">
        {data.map((po) => (
          <li key={po.poNo} className="flex items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium">{po.poNo}</span>
                <PoStatusBadge status={po.status} />
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">{po.date}</p>
            </div>
            <span className="shrink-0 text-sm font-semibold">
              ₩ {po.amount.toLocaleString("ko-KR")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
