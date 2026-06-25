import { createColumnHelper } from "@tanstack/react-table";
import { useNavigate } from "react-router";

import { DataTable } from "@/components/common/DataTable";

import type { Order } from "../schemas/order";
import { OrderRowActions } from "./OrderRowActions";
import { OrderStatusBadge } from "./OrderStatusBadge";

const ch = createColumnHelper<Order>();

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
    cell: (c) => <span className="text-muted-foreground">{c.getValue() || "—"}</span>,
  }),
  ch.accessor("lineCount", { header: "품목 수량" }),
  ch.accessor("totalQty", {
    header: "총 수량",
    cell: (c) => <span>{c.getValue().toLocaleString("ko-KR")}</span>,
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
  return (
    <DataTable
      data={data}
      columns={columns}
      onRowClick={(o) => navigate(`/purchase-orders/${o.id}`)}
    />
  );
}
