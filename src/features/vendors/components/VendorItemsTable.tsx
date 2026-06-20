import { createColumnHelper } from "@tanstack/react-table";
import { MoreVertical } from "lucide-react";

import { DataTable } from "@/components/common/DataTable";

import type { SupplyItem } from "../schemas/vendor";

const ch = createColumnHelper<SupplyItem>();

const columns = [
  ch.accessor("partCode", {
    header: "부품코드",
    cell: (c) => <span className="font-medium">{c.getValue()}</span>,
  }),
  ch.accessor("partName", { header: "부품명" }),
  ch.accessor("unit", { header: "단위" }),
  ch.accessor("unitPrice", {
    header: "단가",
    cell: (c) => <span className="font-medium">₩ {c.getValue().toLocaleString("ko-KR")}</span>,
  }),
  ch.display({
    id: "actions",
    cell: () => (
      <button
        type="button"
        aria-label="품목 작업 메뉴 열기"
        className="rounded-md p-1 text-muted-foreground hover:bg-muted"
      >
        <MoreVertical className="size-4" />
      </button>
    ),
  }),
];

export function VendorItemsTable({ data }: { data: SupplyItem[] }) {
  return <DataTable data={data} columns={columns} />;
}
