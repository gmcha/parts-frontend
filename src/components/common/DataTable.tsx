import { type ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface DataTableProps<T> {
  data: T[];
  // tanstack 컬럼은 셀 값 타입이 열마다 달라 any 허용 (createColumnHelper 관례).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  /** 행 클릭/Enter·Space 시 호출 (네비게이션·선택 등). */
  onRowClick?: (row: T) => void;
  /** 특정 행만 클릭 가능하게 제한 (미지정 시 onRowClick 있으면 전 행 가능). */
  rowClickable?: (row: T) => boolean;
  /** 행별 추가 클래스 (선택 하이라이트 등). */
  rowClassName?: (row: T) => string | undefined;
}

/** tanstack table 공통 래퍼. 헤더/바디 보일러플레이트 + 행 클릭 키보드 접근을 일원화. */
export function DataTable<T>({
  data,
  columns,
  onRowClick,
  rowClickable,
  rowClassName,
}: DataTableProps<T>) {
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
        {table.getRowModel().rows.map((row) => {
          const clickable = !!onRowClick && (rowClickable ? rowClickable(row.original) : true);
          const open = clickable ? () => onRowClick!(row.original) : undefined;
          return (
            <TableRow
              key={row.id}
              onClick={open}
              onKeyDown={
                open
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        open();
                      }
                    }
                  : undefined
              }
              role={open ? "button" : undefined}
              tabIndex={open ? 0 : undefined}
              className={cn(clickable && "cursor-pointer", rowClassName?.(row.original))}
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
