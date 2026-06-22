import { Download } from "lucide-react";
import { useState } from "react";

import { Pagination } from "@/components/common/Pagination";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { fetchAllMovementsForExport, useMovementReport } from "../api/movements";
import { MovementFilters, type MovementFilterValue } from "../components/MovementFilters";
import { MovementHistoryList } from "../components/MovementHistoryList";
import type { Movement } from "../schemas/movement";
import { movementGroupOf } from "../schemas/movement";

const todayStr = () => new Date().toLocaleDateString("sv-SE");
const daysAgoStr = (d: number) => new Date(Date.now() - d * 86_400_000).toLocaleDateString("sv-SE");

// 최근 7일(오늘 포함) 기본
const FILTER_INITIAL: MovementFilterValue = {
  sku: "",
  warehouseId: undefined,
  type: undefined,
  from: daysAgoStr(6),
  to: todayStr(),
};

const PAGE_SIZES = [20, 50, 100];

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

function buildCsv(rows: Movement[]): string {
  const header = ["일시", "부품코드", "부품명", "창고", "유형", "수량변동", "참조번호", "사유"];
  const lines = rows.map((m) =>
    [
      new Date(m.createdAt).toLocaleString("sv-SE"),
      m.sku,
      m.itemName,
      m.warehouseName,
      movementGroupOf(m.type),
      String(m.quantityChange),
      m.referenceNo ?? "",
      m.reason ?? "",
    ]
      .map(csvCell)
      .join(","),
  );
  return [header.join(","), ...lines].join("\n");
}

function downloadCsv(content: string, filename: string) {
  // BOM 추가 — Excel에서 한글 깨짐 방지
  const blob = new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function MovementHistoryPage() {
  const [filter, setFilter] = useState<MovementFilterValue>(FILTER_INITIAL);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [exporting, setExporting] = useState(false);

  const { data, isLoading } = useMovementReport({ ...filter, page, pageSize });

  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const displayPage = Math.min(page, totalPages);

  const changeFilter = (next: MovementFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  const onExport = async () => {
    setExporting(true);
    try {
      const rows = await fetchAllMovementsForExport(filter);
      downloadCsv(buildCsv(rows), `재고이력_${filter.from}_${filter.to}.csv`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">물류 관리 › 재고 › 재고 이력</p>
          <h1 className="mt-1 text-2xl font-bold">재고 이력</h1>
        </div>
        <Button variant="outline" className="gap-1.5" onClick={onExport} disabled={exporting}>
          <Download className="size-4" />
          {exporting ? "내보내는 중…" : "CSV 내보내기"}
        </Button>
      </div>

      <MovementFilters
        value={filter}
        onChange={changeFilter}
        onReset={() => changeFilter(FILTER_INITIAL)}
      />

      <div className="rounded-lg border border-border/40">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-sm text-muted-foreground">
            총 {total.toLocaleString("ko-KR")}건
          </span>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">페이지당</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setPage(1);
              }}
            >
              <SelectTrigger className="w-20">
                <SelectValue>{(v: string) => v}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : !data ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            데이터를 불러오지 못했습니다. 다시 시도해 주세요.
          </div>
        ) : total === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            조건에 맞는 이력이 없습니다.
          </div>
        ) : (
          <MovementHistoryList items={data.items} />
        )}

        <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
