import { Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";

import { useMyBranch } from "../api/salesOrderFormData";
import { DEFAULT_SALES_ORDER_SORT, useSalesOrders } from "../api/salesOrders";
import { SalesOrderFilters, type SalesOrderFilterValue } from "../components/SalesOrderFilters";
import { SalesOrderStatsCards } from "../components/SalesOrderStatsCards";
import { SalesOrderTable } from "../components/SalesOrderTable";

const PAGE_SIZE = 10;
const INITIAL: SalesOrderFilterValue = {
  keyword: "",
  status: "ALL",
  fromDate: "",
  toDate: "",
  sort: DEFAULT_SALES_ORDER_SORT,
};

export function SalesOrderListPage() {
  const navigate = useNavigate();
  const branch = useMyBranch();
  const [filter, setFilter] = useState<SalesOrderFilterValue>(INITIAL);
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useSalesOrders({
    ...filter,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // 총 건수가 줄어 현재 page가 범위를 벗어나면 마지막 페이지로 보정
  if (page > totalPages) {
    setPage(totalPages);
  }

  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

  const changeFilter = (next: SalesOrderFilterValue) => {
    setFilter(next);
    setPage(1); // 필터 바뀌면 1페이지로
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">발주 › 내 지점 발주 요청</p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold">내 지점 발주 요청</h1>
            {branch && (
              <span className="rounded-md bg-muted px-2 py-0.5 text-sm font-medium">
                {branch.name} · {branch.code}
              </span>
            )}
          </div>
        </div>
        <Button className="gap-1.5" onClick={() => navigate("/sales-orders/new")}>
          <Plus className="size-4" />
          발주 요청 등록
        </Button>
      </div>

      <SalesOrderStatsCards stats={data?.stats} isLoading={isLoading} />

      <SalesOrderFilters value={filter} onChange={changeFilter} />

      <div className="rounded-xl border bg-card">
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
          <SalesOrderTable data={data?.items ?? []} />
        )}

        <div className="flex items-center justify-center gap-1 px-4 py-4">
          <Button
            variant="ghost"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            이전
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
            .map((p, idx, arr) => (
              <span key={p} className="flex items-center">
                {idx > 0 && p - arr[idx - 1] > 1 && (
                  <span className="px-1 text-muted-foreground">…</span>
                )}
                <Button
                  variant={p === page ? "default" : "ghost"}
                  size="sm"
                  className="min-w-9"
                  onClick={() => setPage(p)}
                >
                  {p}
                </Button>
              </span>
            ))}
          <Button
            variant="ghost"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            다음
          </Button>
        </div>
      </div>
    </div>
  );
}
