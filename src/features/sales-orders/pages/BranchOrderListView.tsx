import { Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { Pagination } from "@/components/common/Pagination";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getApiErrorMessage } from "@/lib/apiError";

import { useBranchKpis, useCreateForm, useSalesOrders } from "../api/salesOrders";
import { SalesOrderFilters, type SalesOrderFilterValue } from "../components/SalesOrderFilters";
import { SalesOrderStatsCards, type StatCard } from "../components/SalesOrderStatsCards";
import { SalesOrderTable } from "../components/SalesOrderTable";

const PAGE_SIZE = 10;
const INITIAL: SalesOrderFilterValue = {
  keyword: "",
  status: "ALL",
  branchCode: "",
  startDate: "",
  endDate: "",
};

// 지점(BRANCH_*) 주문 목록.
export function BranchOrderListView() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<SalesOrderFilterValue>(INITIAL);
  const [page, setPage] = useState(1);

  // 키워드는 타이핑마다 요청 나가지 않게 디바운스. 나머지(상태/기간)는 즉시 반영.
  const keyword = useDebouncedValue(filter.keyword, 300).trim();

  const changeFilter = (next: SalesOrderFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  const { data: branch } = useCreateForm();
  const { data: stats, isLoading: kpiLoading } = useBranchKpis();
  const { data, isLoading, isFetching, refetch, error } = useSalesOrders({
    keyword,
    status: filter.status,
    startDate: filter.startDate,
    endDate: filter.endDate,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 렌더 중 setState는 네비게이션 transition을 bail시키므로 금지. 표시 페이지만 클램프(state 불변).
  const displayPage = Math.min(page, totalPages);

  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

  const cards: StatCard[] = [
    { label: "진행 중인 구매", value: stats?.total, hint: "취소 제외" },
    { label: "본사 구매 승인 대기", value: stats?.requested },
    { label: "입고 처리 대기", value: stats?.shipped },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">지점 주문 › 내 지점 주문</p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold">내 지점 주문</h1>
            {branch && (
              <span className="rounded-md bg-muted px-2 py-0.5 text-sm font-medium">
                {branch.name} · {branch.code}
              </span>
            )}
          </div>
        </div>
        <Button className="gap-1.5" onClick={() => navigate("/sales-orders/new")}>
          <Plus className="size-4" />
          주문 등록
        </Button>
      </div>

      <SalesOrderStatsCards cards={cards} isLoading={kpiLoading} />

      <SalesOrderFilters value={filter} onChange={changeFilter} />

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

        {error ? (
          <div className="p-10 text-center text-sm text-destructive">
            {getApiErrorMessage(error)}
          </div>
        ) : isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : (
          <SalesOrderTable data={data?.items ?? []} />
        )}

        <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
