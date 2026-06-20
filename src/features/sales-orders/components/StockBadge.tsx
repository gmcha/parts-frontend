import type { StockLevel } from "../schemas/salesOrder";

const STOCK_MAP: Record<StockLevel, { label: string; className: string }> = {
  SHORTAGE: { label: "부족", className: "text-red-600" },
  LOW: { label: "낮음", className: "text-amber-600" },
  NORMAL: { label: "정상", className: "text-emerald-600" },
};

export function StockBadge({ level }: { level: StockLevel }) {
  const s = STOCK_MAP[level];
  return <span className={`text-xs font-medium ${s.className}`}>{s.label}</span>;
}
