import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";

import { Pagination } from "@/components/common/Pagination";

import { DEFAULT_ORDER_SORT, useOrders } from "../api/orders";
import { OrderFilters, type OrderFilterValue } from "../components/OrderFilters";
import { OrderStatsCards } from "../components/OrderStatsCards";
import { OrderTable } from "../components/OrderTable";
import { orderStatusSchema } from "../schemas/order";

const PAGE_SIZE = 8;
const INITIAL: OrderFilterValue = {
  keyword: "",
  status: "ALL",
  fromDate: "",
  toDate: "",
  sort: DEFAULT_ORDER_SORT,
};

// 쿼리파라미터에서 초기 필터를 읽는다. 잘못된 status는 무시하고 기본값으로 폴백.
function readInitialFilter(params: URLSearchParams): OrderFilterValue {
  const statusParam = params.get("status");
  const status = orderStatusSchema.safeParse(statusParam).success
    ? (statusParam as OrderFilterValue["status"])
    : INITIAL.status;

  return {
    ...INITIAL,
    keyword: params.get("keyword") ?? INITIAL.keyword,
    status,
    fromDate: params.get("fromDate") ?? INITIAL.fromDate,
    toDate: params.get("toDate") ?? INITIAL.toDate,
  };
}

export function OrderListPage({ embedded = false }: { embedded?: boolean }) {
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<OrderFilterValue>(() => readInitialFilter(searchParams));
  const [page, setPage] = useState(1);

  // 같은 라우트에 머문 채 URL 쿼리만 바뀌면(예: 챗봇이 다른 필터로 navigate) lazy initializer는
  // 재실행되지 않으므로, 렌더 중 직전 searchParams와 비교해 필터를 다시 읽어 동기화하고 1페이지로 리셋한다(React 권장 패턴).
  // 수동 필터 변경은 URL을 건드리지 않아(searchParams 참조 동일) 덮어쓰지 않는다.
  const [prevSearch, setPrevSearch] = useState(searchParams);
  if (prevSearch !== searchParams) {
    setPrevSearch(searchParams);
    setFilter(readInitialFilter(searchParams));
    setPage(1);
  }

  const { data, isLoading, isFetching, refetch } = useOrders({
    ...filter,
    page,
    pageSize: PAGE_SIZE,
  });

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
      {!embedded && (
        <div>
          <p className="text-sm text-muted-foreground">업무 › 구매 관리 › 구매 요청 현황</p>
          <h1 className="mt-1 text-2xl font-bold">구매 주문</h1>
        </div>
      )}

      <OrderStatsCards
        stats={data?.stats}
        isLoading={isLoading}
        onStatusClick={(status) => {
          setFilter((f) => ({ ...f, status }));
          setPage(1);
        }}
      />

      <OrderFilters value={filter} onChange={changeFilter} onReset={() => changeFilter(INITIAL)} />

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
