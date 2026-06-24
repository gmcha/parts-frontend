import { StatusBadge } from "@/components/common/StatusBadge";

// active(boolean) → 활성/비활성 배지. 비활성은 회색(목업 룩)
const STATUS_MAP = {
  ACTIVE: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50", label: "활성" },
  INACTIVE: { dot: "bg-slate-400", text: "text-slate-500", bg: "bg-slate-100", label: "비활성" },
} as const;

export function WarehouseStatusBadge({ active }: { active: boolean }) {
  const s = active ? STATUS_MAP.ACTIVE : STATUS_MAP.INACTIVE;
  return <StatusBadge dot={s.dot} text={s.text} bg={s.bg} label={s.label} />;
}
