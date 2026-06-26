import { createColumnHelper } from "@tanstack/react-table";
import { MoreVertical } from "lucide-react";

import { DataTable } from "@/components/common/DataTable";
import { formatKstDate } from "@/lib/datetime";

import type { User } from "../schemas/user";
import { UserStatusBadge } from "./UserStatusBadge";

const ch = createColumnHelper<User>();

const columns = [
  ch.accessor("employeeNumber", {
    header: "사번",
    cell: (c) => <span className="font-medium">{c.getValue()}</span>,
  }),
  ch.accessor("name", {
    header: "이름",
    cell: (c) => (
      <div className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-full bg-muted text-xs">
          {c.getValue().charAt(0)}
        </span>
        {c.getValue()}
      </div>
    ),
  }),
  ch.accessor("email", {
    header: "이메일",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}</span>,
  }),
  ch.accessor("position", {
    header: "직급",
    cell: (c) => <span className="text-muted-foreground">{c.getValue() ?? "-"}</span>,
  }),
  ch.accessor("tenancyCode", {
    header: "소속",
    cell: (c) => (
      <span className="text-muted-foreground">
        {c.row.original.tenancyType} · {c.getValue()}
      </span>
    ),
  }),
  ch.accessor("role", {
    header: "ROLE",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}</span>,
  }),
  ch.accessor("status", {
    header: "상태",
    cell: (c) => <UserStatusBadge status={c.getValue()} />,
  }),
  ch.accessor("createdAt", {
    header: "생성일",
    cell: (c) => <span className="text-muted-foreground">{formatKstDate(c.getValue())}</span>,
  }),
  ch.display({
    id: "actions",
    cell: () => (
      <button className="rounded-md p-1 text-muted-foreground hover:bg-muted">
        <MoreVertical className="size-4" />
      </button>
    ),
  }),
];

export function UserTable({
  data,
  onRowClick,
}: {
  data: User[];
  onRowClick?: (user: User) => void;
}) {
  return <DataTable data={data} columns={columns} onRowClick={onRowClick} />;
}
