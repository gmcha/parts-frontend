import { Plus, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { useItems } from "../api/items";
import { ItemDetailPanel } from "../components/ItemDetailPanel";
import { ItemFilters, type ItemFilterValue } from "../components/ItemFilters";
import { ItemTable } from "../components/ItemTable";

const PAGE_SIZE = 10;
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

  const { data, isLoading, isFetching, refetch } = useItems({
    ...filter,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // 총 건수가 줄어 현재 page가 범위를 벗어나면 마지막 페이지로 보정한다.
  // 조회 파라미터(page)와 UI를 같은 값으로 일치시키려면 page 자체가 유효해야 한다.
  // React 공식 "렌더 중 파생 상태 보정" 패턴 — 조건부라 수렴(무한 루프 아님).
  // (useEffect 동기화는 프로젝트 eslint react-hooks/set-state-in-effect 에 막혀 사용 불가)
  if (page > totalPages) {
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

        {isSplit && selectedCode && (
          <ItemDetailPanel code={selectedCode} onClose={() => setSelectedCode(null)} />
        )}
      </div>
    </div>
  );
}
