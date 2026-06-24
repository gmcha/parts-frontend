import { StatusBadge } from "@/components/common/StatusBadge";

import { USER_STATUS_LABEL, type UserStatus } from "../schemas/user";

const STATUS_MAP: Record<UserStatus, { dot: string; text: string; bg: string }> = {
  ACTIVE: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  PENDING: { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50" },
  SUSPENDED: { dot: "bg-red-500", text: "text-red-700", bg: "bg-red-50" },
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <StatusBadge {...STATUS_MAP[status]} label={USER_STATUS_LABEL[status]} />;
}
