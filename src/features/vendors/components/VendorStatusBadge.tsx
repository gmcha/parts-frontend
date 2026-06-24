import { StatusBadge } from "@/components/common/StatusBadge";

import type { VendorStatus } from "../schemas/vendor";

const STATUS_MAP: Record<VendorStatus, { dot: string; text: string; bg: string; label: string }> = {
  ACTIVE: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50", label: "활성" },
  INACTIVE: { dot: "bg-red-500", text: "text-red-700", bg: "bg-red-50", label: "비활성" },
};

export function VendorStatusBadge({ status }: { status: VendorStatus }) {
  return <StatusBadge {...STATUS_MAP[status]} />;
}
