import { createColumnHelper } from "@tanstack/react-table";
import { useNavigate } from "react-router";

import { DataTable } from "@/components/common/DataTable";

import type { Warehouse } from "../schemas/warehouse";
import { WarehouseRowActions } from "./WarehouseRowActions";
import { WarehouseStatusBadge } from "./WarehouseStatusBadge";
import { WarehouseTypeBadge } from "./WarehouseTypeBadge";

const ch = createColumnHelper<Warehouse>();

// 소속 지점 컬럼은 백엔드에 지점 명칭 데이터가 없어 제외 (docs A1)
const columns = [
  ch.accessor("code", {
    header: "창고코드",
    cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
  }),
  ch.accessor("name", {
    header: "창고명",
    cell: (c) => <span className="font-medium">{c.getValue()}</span>,
  }),
  ch.accessor("type", {
    header: "유형",
    cell: (c) => <WarehouseTypeBadge type={c.getValue()} />,
  }),
  ch.accessor("address", {
    header: "주소",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}</span>,
  }),
  ch.accessor("active", {
    header: "상태",
    cell: (c) => <WarehouseStatusBadge active={c.getValue()} />,
  }),
  ch.display({
    id: "actions",
    cell: (c) => <WarehouseRowActions warehouse={c.row.original} />,
  }),
];

export function WarehouseTable({ data }: { data: Warehouse[] }) {
  const navigate = useNavigate();
  return (
    <DataTable
      data={data}
      columns={columns}
      onRowClick={(w) => navigate(`/warehouses/${encodeURIComponent(w.code)}`)}
    />
  );
}
