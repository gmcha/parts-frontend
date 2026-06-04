import type { UserStatus } from "../schemas/user";

const STATUS_MAP: Record<UserStatus, { dot: string; text: string; bg: string }> = {
  ACTIVE: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  PENDING: { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50" },
  SUSPENDED: { dot: "bg-red-500", text: "text-red-700", bg: "bg-red-50" },
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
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
