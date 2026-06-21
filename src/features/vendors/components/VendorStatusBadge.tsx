import { StatusBadge } from "@/components/common/StatusBadge";

import type { VendorStatus } from "../schemas/vendor";

const STATUS_MAP: Record<VendorStatus, { dot: string; text: string; bg: string }> = {
  ACTIVE: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  INACTIVE: { dot: "bg-red-500", text: "text-red-700", bg: "bg-red-50" },
};

export function VendorStatusBadge({ status }: { status: VendorStatus }) {
  return <StatusBadge {...STATUS_MAP[status]} label={status} />;
}
