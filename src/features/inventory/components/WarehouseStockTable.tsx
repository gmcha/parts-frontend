import { createColumnHelper } from "@tanstack/react-table";

import { DataTable } from "@/components/common/DataTable";

import type { StockListItem } from "../schemas/stock";
import { StockStatusBadge } from "./StockStatusBadge";

const ch = createColumnHelper<StockListItem>();

// 창고 상세 안이라 창고 컬럼은 생략 (전부 같은 창고)
const columns = [
  ch.accessor("sku", {
    header: "부품코드",
    cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
  }),
  ch.accessor("itemName", { header: "부품명" }),
  ch.accessor("currentStock", {
    header: "현재고",
    cell: (c) => {
      const s = c.row.original;
      const cls =
        s.status === "NONE"
          ? "font-bold text-red-600"
          : s.status === "SHORTAGE"
            ? "font-bold text-amber-600"
            : "font-bold";
      return <span className={cls}>{c.getValue()}</span>;
    },
  }),
  ch.accessor("safetyStock", {
    header: "안전재고",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}</span>,
  }),
  ch.accessor("status", {
    header: "상태",
    cell: (c) => <StockStatusBadge status={c.getValue()} />,
  }),
];

export function WarehouseStockTable({ data }: { data: StockListItem[] }) {
  return <DataTable data={data} columns={columns} />;
}
