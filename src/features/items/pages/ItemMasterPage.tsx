import { Plus, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Pagination } from "@/components/common/Pagination";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

import { useItems } from "../api/items";
import { ItemDetailPanel } from "../components/ItemDetailPanel";
import { ItemFilters, type ItemFilterValue } from "../components/ItemFilters";
import { ItemTable } from "../components/ItemTable";

const INITIAL_FILTER: ItemFilterValue = {
  keyword: "",
  category: "ALL",
  status: "ALL",
  sort: "recentCreated",
};

export function ItemMasterPage() {
  const [filter, setFilter] = useState<ItemFilterValue>(INITIAL_FILTER);
  const [page, setPage] = useState(1);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  // 키워드는 타이핑마다 요청 나가지 않게 디바운스. 나머지(카테고리/상태/정렬)는 즉시 반영.
  const debouncedKeyword = useDebouncedValue(filter.keyword, 300);

  const { data, isLoading, isFetching, refetch } = useItems({
    ...filter,
    keyword: debouncedKeyword,
    page,
  });

  const total = data?.total ?? 0;
  // totalPages는 최소 1 보장 — 빈 결과(0건)에서 백엔드가 0을 줘도 page 보정이 0/음수로 안 새게.
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  // 총 건수가 줄어 현재 page가 범위를 벗어나면 마지막 페이지로 보정한다.
  // 조회 파라미터(page)와 UI를 같은 값으로 일치시키려면 page 자체가 유효해야 한다.
  // React 공식 "렌더 중 파생 상태 보정" 패턴 — 조건부라 수렴(무한 루프 아님).
  // (useEffect 동기화는 프로젝트 eslint react-hooks/set-state-in-effect 에 막혀 사용 불가)
  // data 도착 후에만 보정 — 로딩 중 total=0(→totalPages=1)에 page가 잘못 리셋되는 것 방지.
  if (data && page > totalPages) {
    setPage(totalPages);
  }

  const changeFilter = (next: ItemFilterValue) => {
    setFilter(next);
    setPage(1); // 필터 바뀌면 1페이지로
  };

  const isSplit = selectedCode !== null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">마스터 › 부품 마스터</p>
          <h1 className="mt-1 text-2xl font-bold">부품 마스터</h1>
        </div>
        {/* 부품 추가 모달은 별도 담당 — 버튼 placeholder만 유지 (disabled) */}
        <Button className="gap-1.5" disabled>
          <Plus className="size-4" />
          부품 추가
        </Button>
      </div>

      <ItemFilters
        value={filter}
        onChange={changeFilter}
        onReset={() => changeFilter(INITIAL_FILTER)}
      />

      <div
        className={isSplit ? "grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px]" : "grid grid-cols-1"}
      >
        <div className="rounded-xl border bg-card">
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

          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </div>

        {isSplit && selectedCode && (
          <ItemDetailPanel code={selectedCode} onClose={() => setSelectedCode(null)} />
        )}
      </div>
    </div>
  );
}
