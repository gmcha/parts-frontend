import { History, PackagePlus } from "lucide-react";
import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { type AdminScope, AdminWarehouseTabs } from "@/components/common/AdminWarehouseTabs";
import { Pagination } from "@/components/common/Pagination";
import { useRole } from "@/features/auth/hooks/useRole";

import { type StockScope, useStockCounts, useStockList } from "../api/stocks";
import { useWarehouseOptions } from "../api/warehouses";
import { StockDetailPanel } from "../components/StockDetailPanel";
import { StockFilters, type StockFilterValue } from "../components/StockFilters";
import { StockSummaryCards } from "../components/StockSummaryCards";
import { StockTable } from "../components/StockTable";
import type { StockListItem, StockStatus } from "../schemas/stock";

const PAGE_SIZE = 20;

const FILTER_INITIAL: StockFilterValue = {
  keyword: "",
  warehouseId: undefined,
  status: "ALL",
  sort: "itemName",
};

// 대시보드에서 ?status=SHORTAGE 처럼 넘어오면 그 상태로 시작.
const STATUS_PARAMS: StockStatus[] = ["NORMAL", "SHORTAGE", "NONE"];

export function StockListPage() {
  const { user, isAdmin, isBranch } = useRole();
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status");
  const [filter, setFilter] = useState<StockFilterValue>(() => ({
    ...FILTER_INITIAL,
    status: STATUS_PARAMS.includes(initialStatus as StockStatus)
      ? (initialStatus as StockStatus)
      : "ALL",
  }));
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<StockListItem | null>(null);
  // 관리자: 본사/지점 탭 + 드롭다운(창고 1곳 또는 '전체 통합').
  const [scope, setScope] = useState<AdminScope | undefined>(undefined);

  // 지점 사용자: 어차피 자기 지점만 보므로 자기 창고로 고정·잠금(파생값, state 불필요).
  const { data: whOptions } = useWarehouseOptions();
  const branchWarehouseId =
    isBranch && user?.tenancyCode
      ? whOptions?.find((w) => w.code === user.tenancyCode)?.id
      : undefined;
  // 표시·조회용 유효 필터: 지점이면 창고를 자기 창고로 덮어쓴다.
  const effectiveFilter = isBranch ? { ...filter, warehouseId: branchWarehouseId } : filter;

  const adminWarehouse = scope?.warehouse;
  // 관리자 '전체(통합)' = 창고 미선택 → tab으로 소속 집계(scope=HQ/BRANCH) 조회.
  const adminScopeType: StockScope | undefined =
    scope && !adminWarehouse ? (scope.tab === "HQ" ? "HQ" : "BRANCH") : undefined;
  // 통합은 목록 API가 scope를 안 받아 목록을 못 좁힌다 → 집계 카드만 보여주고 목록은 안내.
  const adminAll = isAdmin && scope != null && adminWarehouse == null;
  const warehouseId = isAdmin ? adminWarehouse?.id : effectiveFilter.warehouseId;

  // branch/hq = 소속 전체 부족/품절. admin = 선택 창고 or 소속 통합(scope) 부족/품절.
  const { data: counts, isLoading: countsLoading } = useStockCounts(
    isAdmin ? adminWarehouse?.code : undefined,
    isAdmin ? adminScopeType : undefined,
  );
  const { data, isLoading } = useStockList(
    { ...filter, warehouseId, page, pageSize: PAGE_SIZE },
    !isAdmin || adminWarehouse != null, // 관리자는 창고 1곳 확정 후에만 목록 조회
  );

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const displayPage = Math.min(page, totalPages);
  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);
  const isSplit = selected !== null;

  const changeFilter = (next: StockFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  // KPI 카드 클릭 → 해당 상태로 목록 필터(같은 카드 재클릭 시 해제).
  const selectStatus = (status: StockFilterValue["status"]) =>
    changeFilter({ ...filter, status: filter.status === status ? "ALL" : status });

  // 안정 식별자 — AdminWarehouseTabs effect가 onChange를 의존해, 인라인이면 매 렌더 재실행 → 무한 루프.
  const handleScopeChange = useCallback((s: AdminScope) => {
    setScope(s);
    setPage(1);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">업무 › 재고 관리</p>
          <h1 className="mt-1 text-2xl font-bold">재고 관리</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/purchase-orders/new"
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <PackagePlus className="size-4" />
            부족 재고 주문
          </Link>
          <Link
            to="/stock-movements"
            className="flex items-center gap-1.5 rounded-md border border-border/40 px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <History className="size-4" />
            재고 이력
          </Link>
        </div>
      </div>

      {isAdmin && <AdminWarehouseTabs allowAllOption onChange={handleScopeChange} />}

      <StockSummaryCards
        counts={counts}
        isLoading={countsLoading}
        activeStatus={filter.status}
        onSelectStatus={selectStatus}
      />

      <StockFilters
        value={effectiveFilter}
        onChange={changeFilter}
        onReset={() => changeFilter(FILTER_INITIAL)}
        hideWarehouse={isAdmin}
        lockWarehouse={isBranch}
      />

      <div
        className={
          isSplit ? "grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]" : "grid grid-cols-1"
        }
      >
        <div className="rounded-lg border border-border/40">
          {adminAll ? (
            // 통합(전체) 보기 — 목록 API가 소속 scope를 못 받아 위 집계 카드만 통합 노출.
            <div className="p-10 text-center text-sm text-muted-foreground">
              목록은 창고를 선택하면 표시됩니다.
            </div>
          ) : (
            <>
              <div className="px-4 py-3 text-sm text-muted-foreground">
                전체 {total.toLocaleString("ko-KR")}건 중 {startIdx}-{endIdx}
              </div>

              {isLoading ? (
                <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
              ) : !data ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  데이터를 불러오지 못했습니다. 다시 시도해 주세요.
                </div>
              ) : total === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  조건에 맞는 재고가 없습니다.
                </div>
              ) : (
                <StockTable data={data.items} selectedId={selected?.id} onSelect={setSelected} />
              )}

              <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
            </>
          )}
        </div>

        {isSplit && selected && (
          <StockDetailPanel stock={selected} onClose={() => setSelected(null)} />
        )}
      </div>
    </div>
  );
}
