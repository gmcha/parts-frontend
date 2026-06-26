import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import type { ItemListItem } from "../schemas/item";
import { ItemRowActions } from "./ItemRowActions";
import { ItemStatusBadge } from "./ItemStatusBadge";

const ch = createColumnHelper<ItemListItem>();

const nameColumn = ch.accessor("name", {
  header: "부품명",
  cell: (c) => <span className="font-medium">{c.getValue()}</span>,
});

// 코드 외 상세 컬럼 (선택 전 전체 폭에서만 노출)
const detailColumns = [
  ch.accessor("category", { header: "분류" }),
  ch.accessor("unit", { header: "단위" }),
  ch.accessor("safetyStock", {
    header: "안전재고 기준",
    cell: (c) => c.getValue().toLocaleString("ko-KR"),
  }),
  ch.accessor("status", {
    header: "상태",
    cell: (c) => <ItemStatusBadge status={c.getValue()} />,
  }),
  ch.accessor("createdAt", { header: "등록일" }),
];

// 행 동작 메뉴(수정·비활성화/활성화) — 코드(sku)·상태·부품명 전달
const actionsColumn = ch.display({
  id: "actions",
  cell: (c) => (
    <ItemRowActions
      sku={c.row.original.code}
      status={c.row.original.status}
      name={c.row.original.name}
    />
  ),
});

interface Props {
  data: ItemListItem[];
  selectedCode: string | null;
  onSelect: (code: string) => void;
  compact: boolean;
}

export function ItemTable({ data, selectedCode, onSelect, compact }: Props) {
  // 선택 액션은 행(tr)이 아니라 코드 셀의 실제 <button>이 담당 (테이블 탐색 시맨틱 보존)
  const columns = useMemo(() => {
    const codeColumn = ch.accessor("code", {
      header: "부품코드",
      cell: (c) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(c.row.original.code);
          }}
          className="text-left font-semibold hover:underline"
        >
          {c.getValue()}
        </button>
      ),
    });
    return compact
      ? [codeColumn, nameColumn, actionsColumn]
      : [codeColumn, nameColumn, ...detailColumns, actionsColumn];
  }, [compact, onSelect]);

  const table = useReactTable({
    data,
    columns,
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
              aria-selected={isSelected}
              onClick={() => onSelect(row.original.code)}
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
