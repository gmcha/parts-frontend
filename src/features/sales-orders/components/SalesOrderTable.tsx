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
  ch.accessor("soNumber", {
    header: "요청번호",
    cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
  }),
  ch.accessor("requestedAt", {
    header: "요청일",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}</span>,
  }),
  ch.accessor("lineCount", {
    header: "품목",
    cell: (c) => `${c.getValue()}종`,
  }),
  ch.accessor("totalQty", {
    header: "총 수량",
    cell: (c) => c.getValue().toLocaleString("ko-KR"),
  }),
  ch.accessor("status", {
    header: "상태",
    cell: (c) => <SalesOrderStatusBadge status={c.getValue()} showCode />,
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

  // DRAFT·REQUESTED·SHIPPED·CANCELED·REJECTED 행은 상세로 이동 (상세에서 상태/권한별로 분기)
  const canOpen = (order: SalesOrder) =>
    order.status === "DRAFT" ||
    order.status === "REQUESTED" ||
    order.status === "SHIPPED" ||
    order.status === "CANCELED" ||
    order.status === "REJECTED";
  const handleRowOpen = (order: SalesOrder) => {
    if (canOpen(order)) navigate(`/sales-orders/${order.soNumber}`);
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
          const clickable = canOpen(row.original);
          return (
            <TableRow
              key={row.id}
              onClick={() => handleRowOpen(row.original)}
              onKeyDown={(e) => {
                // 행 자체에 포커스됐을 때만 — 내부 버튼(⋮)의 Enter/Space는 무시
                if (
                  clickable &&
                  e.target === e.currentTarget &&
                  (e.key === "Enter" || e.key === " ")
                ) {
                  e.preventDefault();
                  handleRowOpen(row.original);
                }
              }}
              tabIndex={clickable ? 0 : undefined}
              role={clickable ? "link" : undefined}
              className={clickable ? "cursor-pointer" : ""}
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
