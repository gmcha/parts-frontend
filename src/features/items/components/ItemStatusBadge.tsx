import type { ItemStatus } from "../schemas/item";

const STATUS_MAP: Record<ItemStatus, { dot: string; text: string; bg: string }> = {
  ACTIVE: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  INACTIVE: { dot: "bg-muted-foreground", text: "text-muted-foreground", bg: "bg-muted" },
};

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  const s = STATUS_MAP[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${s.bg} ${s.text}`}
    >
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}
