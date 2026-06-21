import { StatusBadge } from "@/components/common/StatusBadge";

import type { PoStatus } from "../schemas/vendor";

const STATUS_MAP: Record<PoStatus, { text: string; bg: string }> = {
  DRAFT: { text: "text-muted-foreground", bg: "bg-muted" },
  PENDING: { text: "text-amber-700", bg: "bg-amber-50" },
  CONFIRMED: { text: "text-indigo-700", bg: "bg-indigo-50" },
  RECEIVED: { text: "text-emerald-700", bg: "bg-emerald-50" },
};

export function PoStatusBadge({ status }: { status: PoStatus }) {
  return <StatusBadge {...STATUS_MAP[status]} label={status} />;
}
