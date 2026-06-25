import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";

import { Pagination } from "@/components/common/Pagination";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

import { type ItemSort, useItems } from "../api/items";
import { ItemDetailPanel } from "../components/ItemDetailPanel";
import { ItemFilters, type ItemFilterValue } from "../components/ItemFilters";
import { ItemTable } from "../components/ItemTable";
import { ITEM_CATEGORIES } from "../schemas/item";

const INITIAL_FILTER: ItemFilterValue = {
  keyword: "",
  category: "ALL",
  status: "ALL",
  sort: "recentCreated",
};

const STATUS_VALUES: ReadonlyArray<ItemFilterValue["status"]> = ["ALL", "ACTIVE", "INACTIVE"];
const SORT_VALUES: ReadonlyArray<ItemSort> = ["recentCreated", "code"];

// 챗봇 액션/딥링크가 넘긴 쿼리파라미터를 초기 필터로 매핑. 알 수 없는 값은 기본값으로 폴백.
function readFilterFromSearch(params: URLSearchParams): ItemFilterValue {
  const category = params.get("category");
  const status = params.get("status");
  const sort = params.get("sort");
  return {
    keyword: params.get("keyword") ?? INITIAL_FILTER.keyword,
    category:
      category === "ALL" || (category && (ITEM_CATEGORIES as readonly string[]).includes(category))
        ? (category as ItemFilterValue["category"])
        : INITIAL_FILTER.category,
    status: STATUS_VALUES.includes(status as ItemFilterValue["status"])
      ? (status as ItemFilterValue["status"])
      : INITIAL_FILTER.status,
    sort: SORT_VALUES.includes(sort as ItemSort) ? (sort as ItemSort) : INITIAL_FILTER.sort,
  };
}

export function ItemMasterPage() {
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<ItemFilterValue>(() => readFilterFromSearch(searchParams));
  const [page, setPage] = useState(1);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  // 같은 라우트에 머문 채 쿼리만 바뀌면(챗봇이 같은 목록을 다른 필터로 navigate) lazy init이
  // 재실행되지 않아 필터가 stale해진다. 렌더 중 직전 searchParams와 비교해 동기화(React 권장 패턴 — effect 불필요).
  // 수동 필터 변경은 URL을 건드리지 않아(searchParams 참조 동일) 덮어쓰지 않는다.
  const [prevSearch, setPrevSearch] = useState(searchParams);
  if (prevSearch !== searchParams) {
    setPrevSearch(searchParams);
    setFilter(readFilterFromSearch(searchParams));
    setPage(1);
  }

  // 키워드는 타이핑마다 요청 나가지 않게 디바운스. 나머지(카테고리/상태/정렬)는 즉시 반영.
  const debouncedKeyword = useDebouncedValue(filter.keyword, 300);

  const { data, isLoading, isFetching, refetch } = useItems({
    ...filter,
    keyword: debouncedKeyword,
    page,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  // 렌더 중 setState(파생 상태 보정)는 네비게이션 transition을 bail시켜 라우팅을 멈추므로 금지.
  // 대신 표시 페이지만 클램프한다(state는 그대로). 범위 밖이면 Pagination이 마지막 유효 페이지를 보여줌.
  const displayPage = Math.min(page, totalPages);

  const changeFilter = (next: ItemFilterValue) => {
    setFilter(next);
    setPage(1); // 필터 바뀌면 1페이지로
  };

  const isSplit = selectedCode !== null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">공통 정보 › 부품 마스터 › 부품 목록</p>
        <h1 className="mt-1 text-2xl font-bold">부품 목록</h1>
      </div>

      <ItemFilters
        value={filter}
        onChange={changeFilter}
        onReset={() => changeFilter(INITIAL_FILTER)}
      />

      <div
        className={
          isSplit ? "grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]" : "grid grid-cols-1"
        }
      >
        <div className="rounded-lg border border-border/40">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm text-muted-foreground">
              총 {total.toLocaleString("ko-KR")}건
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
          ) : !data ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              데이터를 불러오지 못했습니다. 다시 시도해 주세요.
            </div>
          ) : data.items.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              조건에 맞는 부품이 없습니다.
            </div>
          ) : (
            <ItemTable
              data={data.items}
              selectedCode={selectedCode}
              onSelect={setSelectedCode}
              compact={isSplit}
            />
          )}

          <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
        </div>

        {isSplit && selectedCode && (
          <ItemDetailPanel code={selectedCode} onClose={() => setSelectedCode(null)} />
        )}
      </div>
    </div>
  );
}
