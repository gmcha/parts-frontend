import { Ban, Check, CheckCheck, Clock, FileText, type LucideIcon, Truck, X } from "lucide-react";

import { StatusBadge } from "@/components/common/StatusBadge";

import { SALES_ORDER_STATUS_LABEL, type SalesOrderStatus } from "../schemas/salesOrder";

const STATUS_MAP: Record<SalesOrderStatus, { text: string; bg: string; icon: LucideIcon }> = {
  DRAFT: { text: "text-muted-foreground", bg: "bg-muted", icon: FileText },
  REQUESTED: { text: "text-amber-700", bg: "bg-amber-50", icon: Clock },
  APPROVED: { text: "text-emerald-700", bg: "bg-emerald-50", icon: CheckCheck },
  SHIPPED: { text: "text-background", bg: "bg-foreground", icon: Truck },
  DELIVERED: { text: "text-emerald-700", bg: "bg-emerald-50", icon: Check },
  REJECTED: { text: "text-red-700", bg: "bg-red-50", icon: X },
  CANCELED: { text: "text-muted-foreground", bg: "bg-muted", icon: Ban },
};

export function SalesOrderStatusBadge({ status }: { status: SalesOrderStatus }) {
  return <StatusBadge {...STATUS_MAP[status]} label={SALES_ORDER_STATUS_LABEL[status]} />;
}
