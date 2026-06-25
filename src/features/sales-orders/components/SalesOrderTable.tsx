import { createColumnHelper } from "@tanstack/react-table";
import { useNavigate } from "react-router";

import { DataTable } from "@/components/common/DataTable";

import { useSoNav } from "../hooks/useSoNav";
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
    cell: (c) => <span className="text-muted-foreground">{c.getValue() || "—"}</span>,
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
  ch.display({
    id: "actions",
    // DRAFT만 ⋮ 노출(수정·삭제). 그 외 상태는 동작 없음.
    cell: (c) =>
      c.row.original.status === "DRAFT" ? <SalesOrderRowActions order={c.row.original} /> : null,
  }),
];

// DRAFT·REQUESTED·SHIPPED·DELIVERED·CANCELED·REJECTED 행은 상세로 이동 (상세에서 상태/권한별로 분기)
const canOpen = (order: SalesOrder) =>
  order.status === "DRAFT" ||
  order.status === "REQUESTED" ||
  order.status === "SHIPPED" ||
  order.status === "DELIVERED" ||
  order.status === "CANCELED" ||
  order.status === "REJECTED";

export function SalesOrderTable({ data }: { data: SalesOrder[] }) {
  const navigate = useNavigate();
  const { detailPath } = useSoNav();
  return (
    <DataTable
      data={data}
      columns={columns}
      onRowClick={(o) => navigate(detailPath(o.soNumber))}
      rowClickable={canOpen}
    />
  );
}
