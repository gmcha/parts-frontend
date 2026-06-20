import { Check, TriangleAlert } from "lucide-react";

import type { Availability } from "../api/salesOrders";

// 승인 가용성 뱃지 — 승인 가능(APPROVABLE) / 재고 부족(SHORTAGE).
export function AvailabilityBadge({ status }: { status?: Availability }) {
  if (!status) return <span className="text-sm text-muted-foreground">—</span>;
  if (status === "APPROVABLE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
        <Check className="size-3" />
        승인 가능
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
      <TriangleAlert className="size-3" />
      재고 부족
    </span>
  );
}
