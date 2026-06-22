import type { WarehouseType } from "../schemas/warehouse";

// HQ는 강조(filled), DEALER는 보조(subtle) — 목업 룩 반영
const TYPE_MAP: Record<WarehouseType, string> = {
  HQ: "bg-slate-900 text-white",
  DEALER: "bg-slate-100 text-slate-600",
};

export function WarehouseTypeBadge({ type }: { type: WarehouseType }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${TYPE_MAP[type]}`}
    >
      {type}
    </span>
  );
}
