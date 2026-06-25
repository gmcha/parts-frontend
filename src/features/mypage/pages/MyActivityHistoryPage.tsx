import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { Button } from "@/components/ui/button";

import {
  ACTION_LABEL,
  type Activity,
  type ActivityHistoryFilter,
  CATEGORY_BADGE,
  fmtKst,
  useMyActivityHistory,
} from "../api/activities";

const DASH = "—";
const todayStr = () => new Date().toLocaleDateString("sv-SE");
const daysAgoStr = (d: number) => new Date(Date.now() - d * 86_400_000).toLocaleDateString("sv-SE");

// 구분 필터 — ActivityCategory. 지점 작업 중심(입고/출고/조정) + 전체.
const CATEGORY_OPTIONS = [
  { value: "ALL", label: "전체" },
  { value: "INBOUND", label: "입고" },
  { value: "OUTBOUND", label: "출고" },
  { value: "STOCK", label: "재고 조정" },
];

const fieldClass =
  "h-9 rounded-md border border-border/60 bg-transparent px-3 text-sm outline-none focus:border-primary";

// 일시 | 구분 | 작업번호 | 품목 | 수량 — 헤더와 행이 동일 템플릿을 써야 정렬된다.
const COL_TEMPLATE = "grid-cols-[10rem_5rem_minmax(7rem,11rem)_minmax(8rem,1fr)_4rem_5rem]";

export function MyActivityHistoryPage() {
  const navigate = useNavigate();
  const [category, setCategory] = useState("ALL");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState(() => daysAgoStr(29));
  const [to, setTo] = useState(() => todayStr());
  const [applied, setApplied] = useState<ActivityHistoryFilter>(() => ({
    from: daysAgoStr(29),
    to: todayStr(),
  }));

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useMyActivityHistory(applied);

  const groups = data?.pages.flatMap((p) => p.content) ?? [];

  const apply = () =>
    setApplied({
      category: category === "ALL" ? undefined : category,
      q: q.trim() || undefined,
      from: from || undefined,
      to: to || undefined,
    });

  const reset = () => {
    setCategory("ALL");
    setQ("");
    setFrom(daysAgoStr(29));
    setTo(todayStr());
    setApplied({ from: daysAgoStr(29), to: todayStr() });
  };

  const openDetail = (a: Activity) =>
    navigate(`/mypage/activities/detail`, { state: { activity: a } });

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div>
        <p className="text-sm text-muted-foreground">
          <Link to="/mypage" className="hover:underline">
            마이페이지
          </Link>{" "}
          › 내 작업 이력
        </p>
        <div className="mt-1 flex items-center gap-3">
          <Link
            to="/mypage"
            aria-label="마이페이지로"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <h1 className="text-2xl font-bold">내 작업 이력</h1>
        </div>
      </div>

      {/* 필터 */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border/40 p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">구분</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`${fieldClass} w-32`}
          >
            {CATEGORY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">검색(품목)</label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && apply()}
            placeholder="품목명/코드"
            className={`${fieldClass} w-44`}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">시작일</label>
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">종료일</label>
          <input
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
            className={fieldClass}
          />
        </div>
        <Button onClick={apply}>조회</Button>
        <Button variant="outline" onClick={reset}>
          초기화
        </Button>
      </div>

      {/* 표 */}
      <div className="overflow-hidden rounded-lg border border-border/40">
        {/* 컬럼 헤더 */}
        <div
          className={`grid ${COL_TEMPLATE} gap-4 border-b bg-muted/40 px-6 py-2.5 text-xs font-medium text-muted-foreground`}
        >
          <span>일시</span>
          <span>구분</span>
          <span>작업번호 / 주문번호</span>
          <span>품목</span>
          <span className="text-right">종류</span>
          <span className="text-right">총합</span>
        </div>

        <div className="divide-y">
          {isLoading ? (
            <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
          ) : isError ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              불러오지 못했습니다. 다시 시도해 주세요.
            </div>
          ) : groups.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              조건에 맞는 작업 이력이 없습니다.
            </div>
          ) : (
            groups.map((a) => (
              <ActivityRow
                key={a.items[0]?.activityId ?? `${a.targetCode}-${a.action}-${a.createdAt}`}
                a={a}
                onClick={() => openDetail(a)}
              />
            ))
          )}
        </div>

        {hasNextPage && (
          <div className="border-t p-4 text-center">
            <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
              {isFetchingNextPage ? "불러오는 중…" : "더 보기"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function ActivityRow({ a, onClick }: { a: Activity; onClick: () => void }) {
  const items = a.items.filter((it) => it.itemName || it.itemSku);
  const repItem = items.length > 0 ? (items[0].itemName ?? items[0].itemSku ?? DASH) : DASH;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`grid ${COL_TEMPLATE} w-full items-center gap-4 px-6 py-3 text-left transition-colors hover:bg-muted/40`}
    >
      <span className="text-sm text-muted-foreground">{fmtKst(a.createdAt)}</span>
      <span>
        <span
          className={`rounded-md px-2 py-0.5 text-xs font-medium ${CATEGORY_BADGE[a.category] ?? "bg-muted text-muted-foreground"}`}
        >
          {ACTION_LABEL[a.action] ?? a.action}
        </span>
      </span>
      <span className="truncate text-sm font-medium">{a.targetCode ?? DASH}</span>
      <span className="truncate text-sm text-muted-foreground">{repItem}</span>
      <span className="text-right text-sm tabular-nums">
        {items.length > 0 ? `${items.length}종` : DASH}
      </span>
      <span className="text-right text-sm tabular-nums">
        {a.totalQuantity != null ? a.totalQuantity.toLocaleString("ko-KR") : DASH}
      </span>
    </button>
  );
}
