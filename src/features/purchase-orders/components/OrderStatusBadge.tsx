import { Ban, Check, FileText, type LucideIcon, XCircle } from "lucide-react";

import { StatusBadge } from "@/components/common/StatusBadge";

import { ORDER_STATUS_LABEL, type OrderStatus } from "../schemas/order";

const STATUS_MAP: Record<OrderStatus, { text: string; bg: string; icon: LucideIcon }> = {
  DRAFT: { text: "text-muted-foreground", bg: "bg-muted", icon: FileText },
  CONFIRMED: { text: "text-indigo-700", bg: "bg-indigo-50", icon: Check },
  RECEIVED: { text: "text-emerald-700", bg: "bg-emerald-50", icon: Check },
  CANCELED: { text: "text-red-700", bg: "bg-red-50", icon: Ban },
  REJECTED: { text: "text-amber-700", bg: "bg-amber-50", icon: XCircle },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <StatusBadge {...STATUS_MAP[status]} label={ORDER_STATUS_LABEL[status]} />;
}
