import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useLocation, useSearchParams } from "react-router";

import { Pagination } from "@/components/common/Pagination";
import { CHAT_PREFILL_STATE_KEY } from "@/features/chat/schemas/action";

import { DEFAULT_VENDOR_SORT, useVendors, type VendorSort } from "../api/vendors";
import { CreateVendorDialog } from "../components/CreateVendorDialog";
import { VendorFilters, type VendorFilterValue } from "../components/VendorFilters";
import { VendorStatsCards } from "../components/VendorStatsCards";
import { VendorTable } from "../components/VendorTable";
import type { CreateVendorInput } from "../schemas/vendor";

const PAGE_SIZE = 8;

const STATUS_VALUES: VendorFilterValue["status"][] = ["ALL", "ACTIVE", "INACTIVE"];
const SORT_VALUES: VendorSort[] = ["recentTrade", "code"];

// 챗봇 액션이 navigate state로 넘기는 등록 prefill 모양(부분 지정 가능).
type VendorCreatePrefill = Partial<Pick<CreateVendorInput, "name" | "ceo" | "phone" | "address">>;

export function VendorListPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();

  // 쿼리파라미터를 마운트 시 1회 읽어 초기 필터로(잘못된 값이면 기본값 폴백).
  const [filter, setFilter] = useState<VendorFilterValue>(() => {
    const status = searchParams.get("status");
    const sort = searchParams.get("sort");
    return {
      keyword: searchParams.get("keyword") ?? "",
      status: STATUS_VALUES.includes(status as VendorFilterValue["status"])
        ? (status as VendorFilterValue["status"])
        : "ALL",
      sort: SORT_VALUES.includes(sort as VendorSort) ? (sort as VendorSort) : DEFAULT_VENDOR_SORT,
    };
  });
  const [page, setPage] = useState(1);

  // 챗봇 prefill을 마운트 시 1회 읽어(lazy initializer라 mount에만 실행) 등록 모달을 열고 폼을 채운다.
  const [createPrefill, setCreatePrefill] = useState<VendorCreatePrefill | undefined>(
    () =>
      (location.state as Record<string, unknown> | null)?.[CHAT_PREFILL_STATE_KEY] as
        | VendorCreatePrefill
        | undefined,
  );
  const [createOpen, setCreateOpen] = useState(() => Boolean(createPrefill));

  const handleCreateOpenChange = (next: boolean) => {
    setCreateOpen(next);
    // 닫히면 prefill 비워서 이후 수동 등록은 빈 폼으로 시작.
    if (!next) setCreatePrefill(undefined);
  };

  const { data, isLoading, isFetching, refetch } = useVendors({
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

  const changeFilter = (next: VendorFilterValue) => {
    setFilter(next);
    setPage(1); // 필터 바뀌면 1페이지로
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">공통 정보 › 공급사 마스터 › 공급사 목록</p>
          <h1 className="mt-1 text-2xl font-bold">공급사 목록</h1>
        </div>
        <CreateVendorDialog
          open={createOpen}
          onOpenChange={handleCreateOpenChange}
          initialValues={createPrefill}
        />
      </div>

      <VendorStatsCards stats={data?.stats} isLoading={isLoading} />

      <VendorFilters value={filter} onChange={changeFilter} />

      <div className="rounded-lg border border-border/40">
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

        <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
