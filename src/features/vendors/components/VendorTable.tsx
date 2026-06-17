import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { MoreVertical } from "lucide-react";
import { useNavigate } from "react-router";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
            onClick={() => navigate(`/vendors/${row.original.code}`)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate(`/vendors/${row.original.code}`);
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
