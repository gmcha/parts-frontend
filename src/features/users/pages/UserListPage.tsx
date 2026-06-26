import { Download, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Pagination } from "@/components/common/Pagination";
import { Button } from "@/components/ui/button";
import { useRole } from "@/features/auth/hooks/useRole";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

import { fetchAllUsers, useTenancyOptions, useUsers } from "../api/users";
import { UserEditModal } from "../components/UserEditModal";
import { UserFilters } from "../components/UserFilters";
import { UserTable } from "../components/UserTable";
import { INITIAL_USER_FILTER, type UserFilterValue } from "../filters";
import { printUsers } from "../printUsers";
import type { User } from "../schemas/user";

const PAGE_SIZE = 10;

export function UserListPage() {
  const { isAdmin } = useRole();
  const [filter, setFilter] = useState<UserFilterValue>(INITIAL_USER_FILTER);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User | null>(null);
  const [exporting, setExporting] = useState(false);

  // 키워드는 타이핑마다 요청 나가지 않게 디바운스. 나머지(role/소속/상태/정렬)는 즉시 반영.
  const debouncedKeyword = useDebouncedValue(filter.keyword, 300);
  const queryFilter = { ...filter, keyword: debouncedKeyword };

  // server-side: 필터·정렬·페이징을 백엔드에 위임.
  const { data, isLoading, isFetching, refetch } = useUsers(queryFilter, page, PAGE_SIZE);
  const { data: tenancyOptions = [] } = useTenancyOptions();

  const total = data?.totalElements ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, total);
  const pageItems = data?.content ?? [];

  const changeFilter = (next: UserFilterValue) => {
    setFilter(next);
    setPage(1); // 필터 바뀌면 1페이지로
  };

  // 내보내기 — 현재 필터의 전체 사용자를 받아 인쇄 창(→ "PDF로 저장")으로 출력.
  const handleExport = async () => {
    setExporting(true);
    try {
      const users = await fetchAllUsers(queryFilter);
      printUsers(users);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">관리 › 사용자 › 사용자 목록</p>
          <h1 className="mt-1 text-2xl font-bold">사용자 목록</h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-1.5"
            onClick={handleExport}
            disabled={exporting || total === 0}
          >
            <Download className={`size-4 ${exporting ? "animate-pulse" : ""}`} />
            {exporting ? "준비 중…" : "내보내기"}
          </Button>
        </div>
      </div>

      <UserFilters
        value={filter}
        tenancyOptions={tenancyOptions}
        onChange={changeFilter}
        onReset={() => changeFilter(INITIAL_USER_FILTER)}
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

        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : (
          <UserTable
            data={pageItems}
            onRowClick={isAdmin ? setEditing : undefined}
            onEdit={setEditing}
          />
        )}

        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>

      {editing && (
        <UserEditModal
          user={editing}
          tenancyOptions={tenancyOptions}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
