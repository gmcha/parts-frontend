import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";

import { useVendors } from "../api/vendors";
import { CreateVendorDialog } from "../components/CreateVendorDialog";
import { VendorFilters, type VendorFilterValue } from "../components/VendorFilters";
import { VendorStatsCards } from "../components/VendorStatsCards";
import { VendorTable } from "../components/VendorTable";

const PAGE_SIZE = 8;
const INITIAL: VendorFilterValue = { keyword: "", status: "ALL", sort: "recentTrade" };

export function VendorListPage() {
  const [filter, setFilter] = useState<VendorFilterValue>(INITIAL);
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useVendors({
    ...filter,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // 총 건수가 줄어 현재 page가 범위를 벗어나면 마지막 페이지로 보정 (렌더 중 상태 조정)
  if (page > totalPages) {
    setPage(totalPages);
  }

  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

  const changeFilter = (next: VendorFilterValue) => {
    setFilter(next);
    setPage(1); // 필터 바뀌면 1페이지로
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">공급사 › 공급사 목록</p>
          <h1 className="mt-1 text-2xl font-bold">공급사 목록</h1>
        </div>
        <CreateVendorDialog />
      </div>

      <VendorStatsCards stats={data?.stats} isLoading={isLoading} />

      <VendorFilters value={filter} onChange={changeFilter} />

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
        ) : !data ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            데이터를 불러오지 못했습니다. 다시 시도해 주세요.
          </div>
        ) : (
          <VendorTable data={data.items} />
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
