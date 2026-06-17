import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { format } from "date-fns";
import { useNavigate } from "react-router";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { Order } from "../schemas/order";
import { OrderRowActions } from "./OrderRowActions";
import { OrderStatusBadge } from "./OrderStatusBadge";

const ch = createColumnHelper<Order>();

const TODAY = format(new Date(), "yyyy-MM-dd"); // 로컬 기준(UTC 변환 시 자정 근처 하루 밀림 방지)

/** 미입고 상태인데 도착 예정일이 지난 경우 강조 */
function isOverdue(order: Order): boolean {
  if (order.status === "RECEIVED" || order.status === "CANCELED") return false;
  return order.expectedAt !== null && order.expectedAt < TODAY;
}

const columns = [
  ch.accessor("poNo", {
    header: "PO번호",
    cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
  }),
  ch.accessor("vendorName", {
    header: "공급사",
    cell: (c) => (
      <span>
        {c.getValue()} <span className="text-muted-foreground">{c.row.original.vendorCode}</span>
      </span>
    ),
  }),
  ch.accessor("orderedAt", {
    header: "발주일",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}</span>,
  }),
  ch.accessor("expectedAt", {
    header: "도착 예정일",
    cell: (c) => {
      const value = c.getValue();
      if (!value) return <span className="text-muted-foreground">—</span>;
      return (
        <span className={isOverdue(c.row.original) ? "font-medium text-red-600" : ""}>{value}</span>
      );
    },
  }),
  ch.accessor("lineCount", { header: "품목 수량" }),
  ch.accessor("totalQty", {
    header: "총 수량",
    cell: (c) => (
      <span>
        {c.getValue().toLocaleString("ko-KR")}{" "}
        <span className="text-xs text-muted-foreground">{c.row.original.unit}</span>
      </span>
    ),
  }),
  ch.accessor("totalAmount", {
    header: "총 금액",
    cell: (c) => <span className="font-medium">₩ {c.getValue().toLocaleString("ko-KR")}</span>,
  }),
  ch.accessor("status", {
    header: "상태",
    cell: (c) => <OrderStatusBadge status={c.getValue()} />,
  }),
  ch.display({
    id: "actions",
    cell: (c) =>
      // DRAFT(수정·취소·삭제)·CONFIRMED(취소)에서 ⋯ 노출. RECEIVED·CANCELED는 동작 없음
      c.row.original.status === "DRAFT" || c.row.original.status === "CONFIRMED" ? (
        <OrderRowActions order={c.row.original} />
      ) : null,
  }),
];

export function OrderTable({ data }: { data: Order[] }) {
  const navigate = useNavigate();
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
            onClick={() => navigate(`/purchase-orders/${row.original.id}`)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate(`/purchase-orders/${row.original.id}`);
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
