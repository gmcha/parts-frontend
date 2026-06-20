import { Plus, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";

import { useBranchKpis, useCreateForm, useSalesOrders } from "../api/salesOrders";
import { SalesOrderFilters, type SalesOrderFilterValue } from "../components/SalesOrderFilters";
import { SalesOrderStatsCards } from "../components/SalesOrderStatsCards";
import { SalesOrderTable } from "../components/SalesOrderTable";
import { useBranchUser } from "../hooks/useBranchUser";

const PAGE_SIZE = 10;
const INITIAL: SalesOrderFilterValue = {
  keyword: "",
  status: "ALL",
  startDate: "",
  endDate: "",
};

export function SalesOrderListPage() {
  const navigate = useNavigate();
  const { isBranch, isLoading: sessionLoading } = useBranchUser();

  const [filter, setFilter] = useState<SalesOrderFilterValue>(INITIAL);
  const [keyword, setKeyword] = useState(""); // 디바운스된 검색어
  const [page, setPage] = useState(1);

  // 검색어는 입력이 멎으면(300ms) 조회 — 칸을 채울 때마다 자동 호출
  useEffect(() => {
    const t = setTimeout(() => setKeyword(filter.keyword.trim()), 300);
    return () => clearTimeout(t);
  }, [filter.keyword]);

  // 필터(상태·기간·검색어)가 바뀌면 1페이지로
  const changeFilter = (next: SalesOrderFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  const { data: branch } = useCreateForm(isBranch);
  const { data: stats, isLoading: kpiLoading } = useBranchKpis(isBranch);
  const { data, isLoading, isFetching, refetch, error } = useSalesOrders(
    {
      keyword,
      status: filter.status,
      startDate: filter.startDate,
      endDate: filter.endDate,
      page,
      pageSize: PAGE_SIZE,
    },
    isBranch,
  );

  if (!sessionLoading && !isBranch) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        지점 발주 요청은 지점 직원(BRANCH) 전용 화면입니다.
      </div>
    );
  }

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (page > totalPages) {
    setPage(totalPages);
  }

  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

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

      <SalesOrderStatsCards stats={stats} isLoading={kpiLoading} />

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

        {error ? (
          <div className="p-10 text-center text-sm text-destructive">
            {getApiErrorMessage(error)}
          </div>
        ) : isLoading ? (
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
