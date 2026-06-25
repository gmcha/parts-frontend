import { createColumnHelper } from "@tanstack/react-table";
import { useNavigate } from "react-router";

import { DataTable } from "@/components/common/DataTable";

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
  ch.accessor("totalAmount", {
    header: "총 금액",
    cell: (c) => <span className="font-medium">₩ {c.getValue().toLocaleString("ko-KR")}</span>,
  }),
  ch.accessor("status", {
    header: "상태",
    cell: (c) => <SalesOrderStatusBadge status={c.getValue()} />,
  }),
];

// 본사 주문 목록 — 모든 행 클릭 시 상세로 이동(상세에서 역할·상태에 따라 승인/상세 분기).
export function HqSalesOrderTable({ data }: { data: SalesOrder[] }) {
  const navigate = useNavigate();
  return (
    <DataTable
      data={data}
      columns={columns}
      onRowClick={(o) => navigate(`/sales-orders/${o.soNumber}`)}
    />
  );
}
