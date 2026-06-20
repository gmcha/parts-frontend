import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useNavigate } from "react-router";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { SalesOrder } from "../schemas/salesOrder";
import { SalesOrderRowActions } from "./SalesOrderRowActions";
import { SalesOrderStatusBadge } from "./SalesOrderStatusBadge";

const ch = createColumnHelper<SalesOrder>();

const columns = [
  ch.accessor("reqNo", {
    header: "요청번호",
    cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
  }),
  ch.accessor("requestedAt", {
    header: "요청일",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}</span>,
  }),
  ch.accessor("lineCount", { header: "품목" }),
  ch.accessor("totalQty", {
    header: "총 수량",
    cell: (c) => (
      <span>
        {c.getValue().toLocaleString("ko-KR")}{" "}
        <span className="text-xs text-muted-foreground">{c.row.original.unit}</span>
      </span>
    ),
  }),
  ch.accessor("status", {
    header: "상태",
    cell: (c) => <SalesOrderStatusBadge status={c.getValue()} />,
  }),
  ch.display({
    id: "actions",
    // DRAFT만 ⋮ 노출(수정·삭제). 그 외 상태는 동작 없음.
    cell: (c) =>
      c.row.original.status === "DRAFT" ? <SalesOrderRowActions order={c.row.original} /> : null,
  }),
];

export function SalesOrderTable({ data }: { data: SalesOrder[] }) {
  const navigate = useNavigate();
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });

  // DRAFT 행만 수정 화면으로 이동 (그 외 상태는 상세 화면이 아직 없어 비활성)
  const handleRowOpen = (order: SalesOrder) => {
    if (order.status === "DRAFT") navigate(`/sales-orders/${order.reqNo}/edit`);
  };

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
        {table.getRowModel().rows.map((row) => {
          const isDraft = row.original.status === "DRAFT";
          return (
            <TableRow
              key={row.id}
              onClick={() => handleRowOpen(row.original)}
              onKeyDown={(e) => {
                if (isDraft && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  handleRowOpen(row.original);
                }
              }}
              tabIndex={isDraft ? 0 : undefined}
              role={isDraft ? "link" : undefined}
              className={isDraft ? "cursor-pointer" : ""}
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
