import { createColumnHelper } from "@tanstack/react-table";
import { MoreVertical } from "lucide-react";
import { useNavigate } from "react-router";

import { DataTable } from "@/components/common/DataTable";

import type { VendorListItem } from "../schemas/vendor";
import { VendorStatusBadge } from "./VendorStatusBadge";

const ch = createColumnHelper<VendorListItem>();

const columns = [
  ch.accessor("code", {
    header: "공급사 번호",
    cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
  }),
  ch.accessor("name", {
    header: "공급사",
    cell: (c) => (
      <div>
        <div className="font-medium">{c.getValue()}</div>
        <div className="text-xs text-muted-foreground">대표 {c.row.original.contactPerson}</div>
      </div>
    ),
  }),
  ch.accessor("activePoCount", {
    header: "진행 PO",
    cell: (c) => (
      <span className={c.getValue() === 0 ? "text-muted-foreground" : ""}>{c.getValue()}</span>
    ),
  }),
  ch.accessor("revenue30d", {
    header: "30일 거래액",
    cell: (c) => <span className="font-medium">₩ {c.getValue().toLocaleString("ko-KR")}</span>,
  }),
  ch.accessor("active", {
    header: "상태",
    cell: (c) => <VendorStatusBadge status={c.getValue() ? "ACTIVE" : "INACTIVE"} />,
  }),
  ch.display({
    id: "actions",
    cell: () => (
      <button
        type="button"
        aria-label="공급사 작업 메뉴 열기"
        onClick={(e) => e.stopPropagation()}
        className="rounded-md p-1 text-muted-foreground hover:bg-muted"
      >
        <MoreVertical className="size-4" />
      </button>
    ),
  }),
];

export function VendorTable({ data }: { data: VendorListItem[] }) {
  const navigate = useNavigate();
  return (
    <DataTable data={data} columns={columns} onRowClick={(v) => navigate(`/vendors/${v.code}`)} />
  );
}
