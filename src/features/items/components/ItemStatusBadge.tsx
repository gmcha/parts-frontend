import { StatusBadge } from "@/components/common/StatusBadge";

import type { ItemStatus } from "../schemas/item";

const STATUS_MAP: Record<ItemStatus, { dot: string; text: string; bg: string }> = {
  ACTIVE: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  INACTIVE: { dot: "bg-muted-foreground", text: "text-muted-foreground", bg: "bg-muted" },
};

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  return <StatusBadge {...STATUS_MAP[status]} label={status} />;
}
