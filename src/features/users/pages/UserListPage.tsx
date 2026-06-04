import { Download, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { useUsers } from "../api/users";
import { UserFilters, type UserFilterValue } from "../components/UserFilters";
import { UserTable } from "../components/UserTable";

const PAGE_SIZE = 10;
const INITIAL: UserFilterValue = { keyword: "", role: "ALL", status: "ALL" };

export function UserListPage() {
  const [filter, setFilter] = useState<UserFilterValue>(INITIAL);
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useUsers({
    ...filter,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);

  const changeFilter = (next: UserFilterValue) => {
    setFilter(next);
    setPage(1); // 필터 바뀌면 1페이지로
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">관리 › 사용자 › 사용자 목록</p>
          <h1 className="mt-1 text-2xl font-bold">사용자 목록</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-1.5">
            <Download className="size-4" />
            내보내기
          </Button>
          <Button className="gap-1.5">
            <Plus className="size-4" />
            사용자 추가
          </Button>
        </div>
      </div>

      <UserFilters value={filter} onChange={changeFilter} onReset={() => changeFilter(INITIAL)} />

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
        ) : (
          <UserTable data={data?.items ?? []} />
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
