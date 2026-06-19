import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import type { PartListItem } from "../schemas/part";
import { PartStatusBadge } from "./PartStatusBadge";

const ch = createColumnHelper<PartListItem>();

const codeColumn = ch.accessor("code", {
  header: "부품코드",
  cell: (c) => <span className="font-semibold">{c.getValue()}</span>,
});

const nameColumn = ch.accessor("name", {
  header: "부품명",
  cell: (c) => <span className="font-medium">{c.getValue()}</span>,
});

// 선택 전(전체 폭): 모든 컬럼
const fullColumns = [
  codeColumn,
  nameColumn,
  ch.accessor("category", { header: "분류" }),
  ch.accessor("unit", { header: "단위" }),
  ch.accessor("safetyStock", {
    header: "안전재고 기준",
    cell: (c) => c.getValue().toLocaleString("ko-KR"),
  }),
  ch.accessor("status", {
    header: "상태",
    cell: (c) => <PartStatusBadge status={c.getValue()} />,
  }),
  ch.accessor("createdAt", { header: "등록일" }),
];

// 선택 후(상세 패널과 분할): 코드 · 부품명만
const compactColumns = [codeColumn, nameColumn];

interface Props {
  data: PartListItem[];
  selectedCode: string | null;
  onSelect: (code: string) => void;
  compact: boolean;
}

export function PartTable({ data, selectedCode, onSelect, compact }: Props) {
  const table = useReactTable({
    data,
    columns: compact ? compactColumns : fullColumns,
    getCoreRowModel: getCoreRowModel(),
  });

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
        {table.getRowModel().rows.map((row) => {
          const isSelected = row.original.code === selectedCode;
          return (
            <TableRow
              key={row.id}
              onClick={() => onSelect(row.original.code)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(row.original.code);
                }
              }}
              tabIndex={0}
              role="button"
              aria-pressed={isSelected}
              className={cn("cursor-pointer", isSelected && "bg-primary/5 hover:bg-primary/5")}
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
