import type { MovementGroup, MovementType } from "../schemas/movement";
import { movementGroupOf } from "../schemas/movement";

// 그룹별 배지 룩 (입고=진한 네이비, 출고=앰버, 조정=로즈, 기초=회색)
const GROUP_STYLE: Record<MovementGroup, string> = {
  입고: "bg-slate-900 text-white",
  출고: "bg-amber-100 text-amber-800",
  조정: "bg-rose-100 text-rose-700",
  기초: "bg-slate-100 text-slate-600",
};

export function MovementTypeBadge({ type }: { type: MovementType }) {
  const group = movementGroupOf(type);
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${GROUP_STYLE[group]}`}
    >
      {group}
    </span>
  );
}
