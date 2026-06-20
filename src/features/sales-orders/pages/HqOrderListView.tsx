import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";

import { useHqKpis, useSalesOrders } from "../api/salesOrders";
import { HqSalesOrderTable } from "../components/HqSalesOrderTable";
import {
  type BranchOption,
  SalesOrderFilters,
  type SalesOrderFilterValue,
} from "../components/SalesOrderFilters";
import { SalesOrderStatsCards, type StatCard } from "../components/SalesOrderStatsCards";

const PAGE_SIZE = 10;
const INITIAL: SalesOrderFilterValue = {
  keyword: "",
  status: "ALL",
  branchCode: "",
  startDate: "",
  endDate: "",
};

// 지점 디렉터리(임시) — 조직 도메인 연동 전까지 본사 지점 필터용 목업.
// 실제 연동 시 지점/창고 옵션 엔드포인트로 교체.
const BRANCH_OPTIONS: BranchOption[] = [
  { code: "WH-BR-001", name: "강남 1지점" },
  { code: "WH-BR-002", name: "분당 1지점" },
  { code: "WH-BR-003", name: "부산 1지점" },
  { code: "WH-BR-004", name: "대구 1지점" },
];

// 본사(ADMIN/HQ_*) 발주 요청 목록.
export function HqOrderListView() {
  const [filter, setFilter] = useState<SalesOrderFilterValue>(INITIAL);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setKeyword(filter.keyword.trim()), 300);
    return () => clearTimeout(t);
  }, [filter.keyword]);

  const changeFilter = (next: SalesOrderFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  const { data: stats, isLoading: kpiLoading } = useHqKpis();
  const { data, isLoading, isFetching, refetch, error } = useSalesOrders({
    keyword,
    status: filter.status,
    branchCode: filter.branchCode,
    startDate: filter.startDate,
    endDate: filter.endDate,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > totalPages) setPage(totalPages);

  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

  const cards: StatCard[] = [
    { label: "전체 요청", value: stats?.total },
    { label: "승인 대기", value: stats?.requested },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">발주 › 발주 요청</p>
        <h1 className="mt-1 text-2xl font-bold">발주 요청 본사</h1>
      </div>

      <SalesOrderStatsCards cards={cards} isLoading={kpiLoading} />

      <SalesOrderFilters
        value={filter}
        onChange={changeFilter}
        keywordPlaceholder="요청번호, 부품명 코드, 지점명 검색"
        branches={BRANCH_OPTIONS}
      />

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
          <HqSalesOrderTable data={data?.items ?? []} />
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
