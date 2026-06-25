import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import { Pagination } from "@/components/common/Pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useMovementReport } from "../api/movements";
import { MovementFilters, type MovementFilterValue } from "../components/MovementFilters";
import { MovementHistoryList } from "../components/MovementHistoryList";
import { type MovementType, movementTypeSchema } from "../schemas/movement";

const todayStr = () => new Date().toLocaleDateString("sv-SE");
const daysAgoStr = (d: number) => new Date(Date.now() - d * 86_400_000).toLocaleDateString("sv-SE");

// 최근 7일(오늘 포함) 기본
const FILTER_INITIAL: MovementFilterValue = {
  sku: "",
  warehouseId: undefined,
  type: undefined,
  from: daysAgoStr(6),
  to: todayStr(),
};

const PAGE_SIZES = [20, 50, 100];

// 챗봇/대시보드에서 ?sku=&warehouseId=&type=&from=&to= 로 넘어오면 그 조건으로 시작.
// 잘못된 값은 기본 필터로 폴백한다.
function initialFilterFrom(params: URLSearchParams): MovementFilterValue {
  const next: MovementFilterValue = { ...FILTER_INITIAL };

  const sku = params.get("sku");
  if (sku) next.sku = sku;

  const warehouseId = params.get("warehouseId");
  if (warehouseId) {
    const n = Number(warehouseId);
    if (Number.isInteger(n) && n > 0) next.warehouseId = n;
  }

  const type = params.get("type");
  if (type && movementTypeSchema.options.includes(type as MovementType)) {
    next.type = type as MovementType;
  }

  const from = params.get("from");
  if (from) next.from = from;

  const to = params.get("to");
  if (to) next.to = to;

  return next;
}

export function MovementHistoryPage() {
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<MovementFilterValue>(() => initialFilterFrom(searchParams));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // 같은 라우트에 머문 채 쿼리만 바뀌면(예: 챗봇이 같은 목록을 다른 필터로 이동)
  // lazy initializer가 재실행되지 않아 필터가 stale해진다. searchParams 참조가 바뀌면
  // 렌더 중 동일 로직으로 필터를 다시 읽어 동기화하고 페이지를 1로 되돌린다.
  // (수동 필터 변경은 URL을 건드리지 않으므로 여기서 덮어쓰이지 않는다.)
  const [syncedParams, setSyncedParams] = useState(searchParams);
  if (syncedParams !== searchParams) {
    setSyncedParams(searchParams);
    setFilter(initialFilterFrom(searchParams));
    setPage(1);
  }

  const { data, isLoading } = useMovementReport({ ...filter, page, pageSize });

  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const displayPage = Math.min(page, totalPages);

  const changeFilter = (next: MovementFilterValue) => {
    setFilter(next);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">
          업무 ›{" "}
          <Link to="/stocks" className="hover:underline">
            재고 관리
          </Link>{" "}
          › 재고 이력
        </p>
        <div className="mt-1 flex items-center gap-3">
          <Link
            to="/stocks"
            aria-label="재고 조회로"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <h1 className="text-2xl font-bold">재고 이력</h1>
        </div>
      </div>

      <MovementFilters
        value={filter}
        onChange={changeFilter}
        onReset={() => changeFilter(FILTER_INITIAL)}
      />

      <div className="rounded-lg border border-border/40">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-sm text-muted-foreground">
            총 {total.toLocaleString("ko-KR")}건
          </span>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">페이지당</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setPage(1);
              }}
            >
              <SelectTrigger className="w-20">
                <SelectValue>{(v: string) => v}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : !data ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            데이터를 불러오지 못했습니다. 다시 시도해 주세요.
          </div>
        ) : total === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            조건에 맞는 이력이 없습니다.
          </div>
        ) : (
          <MovementHistoryList items={data.items} />
        )}

        <Pagination page={displayPage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
