import { createColumnHelper } from "@tanstack/react-table";

import { DataTable } from "@/components/common/DataTable";

import type { StockListItem } from "../schemas/stock";
import { StockStatusBadge } from "./StockStatusBadge";

const ch = createColumnHelper<StockListItem>();

// 현재고는 상태에 따라 강조 (품절=빨강, 부족=주황)
function currentStockClass(s: StockListItem): string {
  if (s.status === "NONE") return "font-bold text-red-600";
  if (s.status === "SHORTAGE") return "font-bold text-amber-600";
  return "font-bold";
}

// "최근 조정" 컬럼은 목록 응답에 날짜가 없어 제외 (docs B3, 팀 결정)
const columns = [
  ch.accessor("sku", {
    header: "부품코드",
    cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
  }),
  ch.accessor("itemName", { header: "부품명" }),
  ch.accessor("warehouseName", {
    header: "창고",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}</span>,
  }),
  ch.accessor("currentStock", {
    header: "현재고",
    cell: (c) => <span className={currentStockClass(c.row.original)}>{c.getValue()}</span>,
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

interface Props {
  data: StockListItem[];
  selectedId?: number;
  onSelect: (stock: StockListItem) => void;
}

export function StockTable({ data, selectedId, onSelect }: Props) {
  return (
    <DataTable
      data={data}
      columns={columns}
      onRowClick={onSelect}
      rowClassName={(s) => (s.id === selectedId ? "bg-primary/5" : undefined)}
    />
  );
}
