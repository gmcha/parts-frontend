import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";

import { Pagination } from "@/components/common/Pagination";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getApiErrorMessage } from "@/lib/apiError";

import { useHqKpis, useSalesOrders, useWarehouseOptions } from "../api/salesOrders";
import { HqSalesOrderTable } from "../components/HqSalesOrderTable";
import { SalesOrderFilters, type SalesOrderFilterValue } from "../components/SalesOrderFilters";
import { SalesOrderStatsCards, type StatCard } from "../components/SalesOrderStatsCards";
import { salesOrderStatusSchema } from "../schemas/salesOrder";

const PAGE_SIZE = 10;
const INITIAL: SalesOrderFilterValue = {
  keyword: "",
  status: "ALL",
  branchCode: "",
  startDate: "",
  endDate: "",
};

// 쿼리파라미터로 받은 status를 검증해 유효하면 필터 값으로, 아니면 기본값(ALL)으로 폴백.
function parseStatusParam(raw: string | null): SalesOrderFilterValue["status"] {
  if (raw === "ALL") return "ALL";
  return salesOrderStatusSchema.safeParse(raw).success
    ? (raw as SalesOrderFilterValue["status"])
    : INITIAL.status;
}

// URL 쿼리파라미터(status/startDate/endDate/keyword)에서 필터 값을 만든다.
function filterFromParams(params: URLSearchParams): SalesOrderFilterValue {
  return {
    ...INITIAL,
    keyword: params.get("keyword") ?? INITIAL.keyword,
    status: parseStatusParam(params.get("status")),
    startDate: params.get("startDate") ?? INITIAL.startDate,
    endDate: params.get("endDate") ?? INITIAL.endDate,
  };
}

// 본사(ADMIN/HQ_*) 주문 목록.
export function HqOrderListView({ embedded = false }: { embedded?: boolean }) {
  const [searchParams] = useSearchParams();
  // 마운트 시 URL 쿼리파라미터(status/startDate/endDate/keyword)를 초기 필터로 읽는다.
  const [filter, setFilter] = useState<SalesOrderFilterValue>(() => filterFromParams(searchParams));
  const [page, setPage] = useState(1);

  // 같은 라우트에 머문 채 쿼리만 바뀌면(예: 챗봇이 같은 목록을 다른 필터로 이동) lazy init이
  // 재실행되지 않으므로, 렌더 중 직전 searchParams와 비교해 변경 시 필터를 다시 읽어 동기화하고
  // 페이지를 1로 리셋한다. effect 대신 렌더 중 setState라 cascading render 없이 즉시 반영된다.
  const [prevSearch, setPrevSearch] = useState(searchParams);
  if (prevSearch !== searchParams) {
    setPrevSearch(searchParams);
    setFilter(filterFromParams(searchParams));
    setPage(1);
  }

  // 키워드는 타이핑마다 요청 나가지 않게 디바운스. 나머지(상태/지점/기간)는 즉시 반영.
  const keyword = useDebouncedValue(filter.keyword, 300).trim();

  const changeFilter = (next: SalesOrderFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  // 지점 필터 옵션 — 인벤토리 도메인의 지점(입고) 창고 목록.
  const { data: branches = [] } = useWarehouseOptions("BRANCH_INBOUND");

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
  // 렌더 중 setState는 네비게이션 transition을 bail시키므로 금지. 표시 페이지만 클램프(state 불변).
  const displayPage = Math.min(page, totalPages);

  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

  const cards: StatCard[] = [
    { label: "전체 판매 요청", value: stats?.total, hint: "취소·반려 제외" },
    { label: "판매 승인 대기", value: stats?.requested },
  ];

  return (
    <div className="flex flex-col gap-6">
      {!embedded && (
        <div>
          <p className="text-sm text-muted-foreground">업무 › 판매 관리 › 판매 요청 현황</p>
          <h1 className="mt-1 text-2xl font-bold">판매 요청 현황</h1>
        </div>
      )}

      <SalesOrderStatsCards cards={cards} isLoading={kpiLoading} />

      <SalesOrderFilters
        value={filter}
        onChange={changeFilter}
        onReset={() => changeFilter(INITIAL)}
        keywordPlaceholder="요청번호, 부품명 코드, 지점명 검색"
        branches={branches}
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
          <HqSalesOrderTable data={data?.items ?? []} />
        )}

        <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
