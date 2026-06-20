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
import { SalesOrderStatusBadge } from "./SalesOrderStatusBadge";

const ch = createColumnHelper<SalesOrder>();

const columns = [
  ch.accessor("soNumber", {
    header: "요청번호",
    cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
  }),
  ch.accessor("warehouseName", {
    header: "지점",
    cell: (c) => (
      <div className="flex flex-col leading-tight">
        <span>{c.getValue() ?? "—"}</span>
        {c.row.original.warehouseCode && (
          <span className="text-xs text-muted-foreground">{c.row.original.warehouseCode}</span>
        )}
      </div>
    ),
  }),
  ch.accessor("requesterName", {
    header: "요청자",
    cell: (c) => c.getValue() ?? "—",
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
];

// 본사 발주 요청 목록 — 모든 행 클릭 시 상세로 이동(상세에서 역할·상태에 따라 승인/상세 분기).
export function HqSalesOrderTable({ data }: { data: SalesOrder[] }) {
  const navigate = useNavigate();
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });

  const open = (order: SalesOrder) => navigate(`/sales-orders/${order.soNumber}`);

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
            onClick={() => open(row.original)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                open(row.original);
              }
            }}
            tabIndex={0}
            role="link"
            className="cursor-pointer"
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
