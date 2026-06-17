import { Ban, Check, FileText } from "lucide-react";

import type { OrderStatus } from "../schemas/order";

const STATUS_MAP: Record<OrderStatus, { text: string; bg: string; icon: typeof Check | null }> = {
  DRAFT: { text: "text-muted-foreground", bg: "bg-muted", icon: FileText },
  CONFIRMED: { text: "text-indigo-700", bg: "bg-indigo-50", icon: Check },
  RECEIVED: { text: "text-emerald-700", bg: "bg-emerald-50", icon: Check },
  CANCELED: { text: "text-red-700", bg: "bg-red-50", icon: Ban },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const s = STATUS_MAP[status];
  const Icon = s.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${s.bg} ${s.text}`}
    >
      {Icon && <Icon className="size-3" />}
      {status}
    </span>
  );
}
