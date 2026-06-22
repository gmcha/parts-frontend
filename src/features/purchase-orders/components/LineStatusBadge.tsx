import { Check } from "lucide-react";

import { StatusBadge } from "@/components/common/StatusBadge";

import type { LineStatus } from "../schemas/order";

const STATUS_MAP: Record<LineStatus, { label: string; text: string; bg: string; check: boolean }> =
  {
    WAITING: { label: "대기", text: "text-muted-foreground", bg: "bg-muted", check: false },
    PARTIAL: { label: "부분", text: "text-amber-700", bg: "bg-amber-50", check: false },
    COMPLETED: { label: "완료", text: "text-emerald-700", bg: "bg-emerald-50", check: true },
  };

export function LineStatusBadge({ status }: { status: LineStatus }) {
  const s = STATUS_MAP[status];
  return <StatusBadge bg={s.bg} text={s.text} label={s.label} icon={s.check ? Check : undefined} />;
}
