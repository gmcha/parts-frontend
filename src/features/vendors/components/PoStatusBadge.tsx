import type { PoStatus } from "../schemas/vendor";

const STATUS_MAP: Record<PoStatus, { text: string; bg: string }> = {
  DRAFT: { text: "text-muted-foreground", bg: "bg-muted" },
  PENDING: { text: "text-amber-700", bg: "bg-amber-50" },
  CONFIRMED: { text: "text-indigo-700", bg: "bg-indigo-50" },
  RECEIVED: { text: "text-emerald-700", bg: "bg-emerald-50" },
};

export function PoStatusBadge({ status }: { status: PoStatus }) {
  const s = STATUS_MAP[status];
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${s.bg} ${s.text}`}
    >
      {status}
    </span>
  );
}
