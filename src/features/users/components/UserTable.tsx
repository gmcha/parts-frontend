import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { MoreVertical } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
    cell: (c) => <span className="text-muted-foreground">{c.getValue().slice(0, 10)}</span>,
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
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });

  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((hg) => (
          <TableRow key={hg.id}>
            {hg.headers.map((h) => (
              <TableHead key={h.id}>
                {flexRender(h.column.columnDef.header, h.getContext())}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow
            key={row.id}
            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
            onKeyDown={
              onRowClick
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onRowClick(row.original);
                    }
                  }
                : undefined
            }
            role={onRowClick ? "button" : undefined}
            tabIndex={onRowClick ? 0 : undefined}
            className={onRowClick ? "cursor-pointer" : undefined}
          >
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
