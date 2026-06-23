import { AlertTriangle, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { Pagination } from "@/components/common/Pagination";
import { Button } from "@/components/ui/button";

import { DEFAULT_ORDER_SORT, useOrders } from "../api/orders";
import { useReplenishNeededCount } from "../api/replenishment";
import { OrderFilters, type OrderFilterValue } from "../components/OrderFilters";
import { OrderStatsCards } from "../components/OrderStatsCards";
import { OrderTable } from "../components/OrderTable";

const PAGE_SIZE = 8;
const INITIAL: OrderFilterValue = {
  keyword: "",
  status: "ALL",
  fromDate: "",
  toDate: "",
  sort: DEFAULT_ORDER_SORT,
};

export function OrderListPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<OrderFilterValue>(INITIAL);
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useOrders({
    ...filter,
    page,
    pageSize: PAGE_SIZE,
  });
  // 발주 필요(부족+품절) 건수 — 0이면 경고 버튼 숨김
  const { data: needCount = 0 } = useReplenishNeededCount();

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 렌더 중 setState는 네비게이션 transition을 bail시키므로 금지. 표시 페이지만 클램프(state 불변).
  const displayPage = Math.min(page, totalPages);

  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

  const changeFilter = (next: OrderFilterValue) => {
    setFilter(next);
    setPage(1); // 필터 바뀌면 1페이지로
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">› 구매 발주</p>
          <h1 className="mt-1 text-2xl font-bold">구매 주문</h1>
        </div>
        <div className="flex gap-2">
          {needCount > 0 && (
            <Button
              variant="outline"
              className="gap-1.5 border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800"
              onClick={() => navigate("/purchase-orders/replenish")}
            >
              <AlertTriangle className="size-4" />
              발주 필요
              <span className="ml-0.5 rounded bg-amber-200 px-1.5 text-xs font-semibold text-amber-800">
                {needCount}
              </span>
            </Button>
          )}
          <Button className="gap-1.5" onClick={() => navigate("/purchase-orders/new")}>
            <Plus className="size-4" />
            구매 주문 등록
          </Button>
        </div>
      </div>

      <OrderStatsCards
        stats={data?.stats}
        isLoading={isLoading}
        onStatusClick={(status) => {
          setFilter((f) => ({ ...f, status }));
          setPage(1);
        }}
      />

      <OrderFilters value={filter} onChange={changeFilter} />

      <div className="rounded-lg border border-border/40">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-sm text-muted-foreground">
            전체 {total}건 중 {startIdx}-{endIdx}
          </span>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            새로고침
          </button>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : (
          <OrderTable data={data?.items ?? []} />
        )}

        <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
