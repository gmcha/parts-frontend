import { createColumnHelper } from "@tanstack/react-table";
import { useMemo } from "react";

import { DataTable } from "@/components/common/DataTable";
import { formatKstDate } from "@/lib/datetime";

import type { User } from "../schemas/user";
import { UserRowActions } from "./UserRowActions";
import { UserStatusBadge } from "./UserStatusBadge";

const ch = createColumnHelper<User>();

const baseColumns = [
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
];

export function UserTable({
  data,
  onRowClick,
  onEdit,
}: {
  data: User[];
  onRowClick?: (user: User) => void;
  onEdit: (user: User) => void;
}) {
  // 행 동작 메뉴(수정·비활성화/활성화) — onEdit 콜백을 잡아 셀에서 호출하도록 컬럼을 합성
  const columns = useMemo(
    () => [
      ...baseColumns,
      ch.display({
        id: "actions",
        cell: (c) => <UserRowActions user={c.row.original} onEdit={onEdit} />,
      }),
    ],
    [onEdit],
  );

  return <DataTable data={data} columns={columns} onRowClick={onRowClick} />;
}
