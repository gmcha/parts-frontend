import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { Pagination } from "@/components/common/Pagination";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getApiErrorMessage } from "@/lib/apiError";

import { useSalesOrders } from "../api/salesOrders";
import { SalesOrderFilters, type SalesOrderFilterValue } from "../components/SalesOrderFilters";
import { SalesOrderTable } from "../components/SalesOrderTable";

const PAGE_SIZE = 10;
const INITIAL: SalesOrderFilterValue = {
  keyword: "",
  status: "ALL",
  branchCode: "",
  startDate: "",
  endDate: "",
};

/**
 * 관리자 전용 — 선택 지점의 구매 요청(SO) 목록. 구매 요청 현황 지점 탭에서 쓴다.
 * branchCode로 그 지점만 조회한다(지점 KPI·내 지점 배지는 호출자 스코프라 생략).
 */
export function AdminBranchRequestView({
  branchCode,
  branchName,
}: {
  branchCode: string;
  branchName?: string;
}) {
  const [filter, setFilter] = useState<SalesOrderFilterValue>(INITIAL);
  const [page, setPage] = useState(1);

  const keyword = useDebouncedValue(filter.keyword, 300).trim();

  const changeFilter = (next: SalesOrderFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  const { data, isLoading, isFetching, refetch, error } = useSalesOrders(
    {
      keyword,
      status: filter.status,
      branchCode,
      startDate: filter.startDate,
      endDate: filter.endDate,
      page,
      pageSize: PAGE_SIZE,
    },
    Boolean(branchCode), // 지점 확정 후 조회
  );

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const displayPage = Math.min(page, totalPages);
  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-6">
      {branchName && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          조회 지점
          <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">
            {branchName} · {branchCode}
          </span>
        </div>
      )}

      <SalesOrderFilters
        value={filter}
        onChange={changeFilter}
        onReset={() => changeFilter(INITIAL)}
      />

      <div className="rounded-lg border border-border">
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
        ) : total === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            조건에 맞는 구매 요청이 없습니다.
          </div>
        ) : (
          <SalesOrderTable data={data?.items ?? []} />
        )}

        <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
