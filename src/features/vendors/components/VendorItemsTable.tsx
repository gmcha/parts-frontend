import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { MoreVertical } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
  ch.accessor("leadTimeDays", {
    header: "리드타임",
    cell: (c) => <span className="text-muted-foreground">{c.getValue()}일</span>,
  }),
  ch.display({
    id: "actions",
    cell: () => (
      <button className="rounded-md p-1 text-muted-foreground hover:bg-muted">
        <MoreVertical className="size-4" />
      </button>
    ),
  }),
];

export function VendorItemsTable({ data }: { data: SupplyItem[] }) {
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
          <TableRow key={row.id}>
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
