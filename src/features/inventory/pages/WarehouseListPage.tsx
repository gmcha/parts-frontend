import { useMemo, useState } from "react";

import { Pagination } from "@/components/common/Pagination";
import { useRole } from "@/features/auth/hooks/useRole";

import { useWarehouses } from "../api/warehouses";
import { WarehouseFilters, type WarehouseFilterValue } from "../components/WarehouseFilters";
import { WarehouseTable } from "../components/WarehouseTable";
import type { Warehouse } from "../schemas/warehouse";

const PAGE_SIZE = 10;

const FILTER_INITIAL: WarehouseFilterValue = { keyword: "", type: "ALL", status: "ALL" };

// 서버에 검색/필터가 없어 전량 로드 후 클라이언트에서 필터·정렬·페이지 (docs A2)
function applyFilter(items: Warehouse[], f: WarehouseFilterValue): Warehouse[] {
  const kw = f.keyword.trim().toLowerCase();
  return items
    .filter((w) => {
      if (kw && !w.code.toLowerCase().includes(kw) && !w.name.toLowerCase().includes(kw)) {
        return false;
      }
      if (f.type !== "ALL" && w.type !== f.type) return false;
      if (f.status === "ACTIVE" && !w.active) return false;
      if (f.status === "INACTIVE" && w.active) return false;
      return true;
    })
    .sort((a, b) => a.code.localeCompare(b.code));
}

export function WarehouseListPage() {
  const [filter, setFilter] = useState<WarehouseFilterValue>(FILTER_INITIAL);
  const [page, setPage] = useState(1);

  const { isHq, isAdmin } = useRole();
  // 본사 사용자(매니저·직원)는 지점(DEALER) 창고를 보지 않는다. 관리자는 전체.
  const hqOnly = isHq && !isAdmin;

  const { data, isLoading } = useWarehouses();

  const scoped = useMemo(
    () => (hqOnly ? (data ?? []).filter((w) => w.type === "HQ") : (data ?? [])),
    [data, hqOnly],
  );
  const filtered = useMemo(() => applyFilter(scoped, filter), [scoped, filter]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const displayPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((displayPage - 1) * PAGE_SIZE, displayPage * PAGE_SIZE);

  const changeFilter = (next: WarehouseFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">공통 정보 › 창고 마스터 › 창고 목록</p>
        <h1 className="mt-1 text-2xl font-bold">창고 목록</h1>
      </div>

      <WarehouseFilters
        value={filter}
        onChange={changeFilter}
        onReset={() => changeFilter(FILTER_INITIAL)}
      />

      <div className="rounded-lg border border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-sm text-muted-foreground">전체 {total}개</span>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : !data ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            데이터를 불러오지 못했습니다. 다시 시도해 주세요.
          </div>
        ) : total === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            조건에 맞는 창고가 없습니다.
          </div>
        ) : (
          <WarehouseTable data={pageItems} />
        )}

        <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
