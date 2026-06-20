import { Check, TriangleAlert } from "lucide-react";

import { StatusBadge } from "@/components/common/StatusBadge";

import type { Availability } from "../api/salesOrders";

// 승인 가용성 뱃지 — 승인 가능(APPROVABLE) / 재고 부족(SHORTAGE).
export function AvailabilityBadge({ status }: { status?: Availability }) {
  if (!status) return <span className="text-sm text-muted-foreground">—</span>;
  return status === "APPROVABLE" ? (
    <StatusBadge bg="bg-emerald-50" text="text-emerald-700" icon={Check} label="승인 가능" />
  ) : (
    <StatusBadge bg="bg-red-50" text="text-red-700" icon={TriangleAlert} label="재고 부족" />
  );
}
