import { StatusBadge } from "@/components/common/StatusBadge";

import type { StockStatus } from "../schemas/stock";
import { STOCK_STATUS_LABEL } from "../schemas/stock";

const STATUS_MAP: Record<StockStatus, { dot: string; text: string; bg: string }> = {
  NORMAL: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  SHORTAGE: { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50" },
  NONE: { dot: "bg-red-500", text: "text-red-700", bg: "bg-red-50" },
};

export function StockStatusBadge({ status }: { status: StockStatus }) {
  return <StatusBadge {...STATUS_MAP[status]} label={STOCK_STATUS_LABEL[status]} />;
}
