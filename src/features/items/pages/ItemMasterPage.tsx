import { Plus, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { useItems } from "../api/items";
import { ItemDetailPanel } from "../components/ItemDetailPanel";
import { ItemFilters, type ItemFilterValue } from "../components/ItemFilters";
import { ItemFormDialog } from "../components/ItemFormDialog";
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
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, isFetching, refetch } = useItems({
    ...filter,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // 총 건수가 줄어 page가 범위를 벗어나도 상태를 고치지 않고, 사용 시점에 clamp한다.
  // (렌더/이펙트 중 setState를 피해 cascading 렌더 방지 — 목업도 범위 초과 시 마지막 페이지 반환)
  const currentPage = Math.min(page, totalPages);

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
        <ItemFormDialog
          mode="create"
          open={createOpen}
          onOpenChange={setCreateOpen}
          trigger={
            <Button className="gap-1.5">
              <Plus className="size-4" />
              부품 추가
            </Button>
          }
        />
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
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              이전
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="flex items-center">
                  {idx > 0 && p - arr[idx - 1] > 1 && (
                    <span className="px-1 text-muted-foreground">…</span>
                  )}
                  <Button
                    variant={p === currentPage ? "default" : "ghost"}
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
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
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
