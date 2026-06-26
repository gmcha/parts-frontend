import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { Button } from "@/components/ui/button";
import { useRole } from "@/features/auth/hooks/useRole";
import { formatKstTime, groupByKstDate } from "@/lib/datetime";

import {
  ACTION_LABEL,
  type Activity,
  activityDetailPath,
  type ActivityHistoryFilter,
  BRANCH_CATEGORIES,
  CATEGORY_BADGE,
  CATEGORY_LABEL,
  HQ_CATEGORIES,
  useMyActivityHistory,
} from "../api/activities";
import { ActivityDateHeader } from "../components/ActivityDateHeader";

const DASH = "—";
const todayStr = () => new Date().toLocaleDateString("sv-SE");
const daysAgoStr = (d: number) => new Date(Date.now() - d * 86_400_000).toLocaleDateString("sv-SE");

// 챗봇/딥링크에서 ?category=&q=&from=&to= 로 넘어오면 그 조건으로 시작. 잘못된 값은 기본값 폴백.
type FormState = { category: string; q: string; from: string; to: string };
function initialFormFrom(params: URLSearchParams): FormState {
  const category = params.get("category");
  return {
    category: category && CATEGORY_LABEL[category] ? category : "ALL",
    q: params.get("q") ?? "",
    from: params.get("from") || daysAgoStr(29),
    to: params.get("to") || todayStr(),
  };
}
// 폼값 → 적용 필터(category=ALL이면 미지정).
function appliedFrom(f: FormState): ActivityHistoryFilter {
  return {
    category: f.category === "ALL" ? undefined : f.category,
    q: f.q.trim() || undefined,
    from: f.from || undefined,
    to: f.to || undefined,
  };
}

const fieldClass =
  "h-9 rounded-md border border-border/60 bg-transparent px-3 text-sm outline-none focus:border-primary";

// 일시 | 구분 | 작업번호 | 품목 | 수량 — 헤더와 행이 동일 템플릿을 써야 정렬된다.
const COL_TEMPLATE = "grid-cols-[5rem_6rem_minmax(7rem,11rem)_minmax(8rem,1fr)_4rem_5rem]";

export function MyActivityHistoryPage() {
  const navigate = useNavigate();
  const { isBranch } = useRole();
  // 지점은 본인이 생성 못 하는 구분(발주·공급사·재고 조정·창고·사용자)을 숨긴다.
  const categoryOptions = [
    { value: "ALL", label: "전체" },
    ...(isBranch ? BRANCH_CATEGORIES : HQ_CATEGORIES).map((c) => ({
      value: c,
      label: CATEGORY_LABEL[c] ?? c,
    })),
  ];
  // 딥링크 파라미터로 폼·적용 필터를 초기화한다(챗봇이 카테고리·기간을 지정해 보낼 수 있음).
  const [searchParams] = useSearchParams();
  const init = initialFormFrom(searchParams);
  const [category, setCategory] = useState(init.category);
  const [q, setQ] = useState(init.q);
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [applied, setApplied] = useState<ActivityHistoryFilter>(() => appliedFrom(init));

  // 같은 라우트에 머문 채 쿼리만 바뀌면 lazy init이 재실행되지 않아 stale → 렌더 중 동기화.
  // (수동 필터 변경은 URL을 안 건드리므로 덮어쓰이지 않는다. 이 repo eslint은 useEffect setState 금지.)
  const [syncedParams, setSyncedParams] = useState(searchParams);
  if (syncedParams !== searchParams) {
    setSyncedParams(searchParams);
    const f = initialFormFrom(searchParams);
    setCategory(f.category);
    setQ(f.q);
    setFrom(f.from);
    setTo(f.to);
    setApplied(appliedFrom(f));
  }

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useMyActivityHistory(applied);

  const groups = data?.pages.flatMap((p) => p.content) ?? [];

  const apply = () => setApplied(appliedFrom({ category, q, from, to }));

  const reset = () => {
    setCategory("ALL");
    setQ("");
    setFrom(daysAgoStr(29));
    setTo(todayStr());
    setApplied({ from: daysAgoStr(29), to: todayStr() });
  };

  // 작업번호에 맞는 도메인 상세로(구매/판매 등). 전용 상세 없는 종류만 일반 활동 상세로 폴백.
  const openDetail = (a: Activity) => {
    const path = activityDetailPath(a, isBranch);
    if (path) {
      navigate(path, {
        state: { soNavFrom: { path: "/mypage/activities" } },
      });
    } else {
      navigate("/mypage/activities/detail", { state: { activity: a } });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div>
        <p className="text-sm text-muted-foreground">MY › 나의 작업 이력</p>
        <h1 className="mt-1 text-2xl font-bold">나의 작업 이력</h1>
      </div>

      {/* 필터 */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">구분</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`${fieldClass} w-32`}
          >
            {categoryOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">검색(작업번호·품목)</label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && apply()}
            placeholder="작업번호·품목명/코드"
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
      <div className="overflow-hidden rounded-lg border border-border">
        {/* 컬럼 헤더 */}
        <div className="overflow-x-auto">
          <div
            className={`grid ${COL_TEMPLATE} gap-4 border-b bg-muted/40 px-6 py-2.5 text-xs font-medium text-muted-foreground`}
          >
            <span>시각</span>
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
              groupByKstDate(groups, (a) => a.createdAt).map((dg) => (
                <div key={dg.date}>
                  <ActivityDateHeader date={dg.date} count={dg.items.length} />
                  <div className="divide-y divide-border/40">
                    {dg.items.map((a) => (
                      <ActivityRow
                        key={a.items[0]?.activityId ?? `${a.targetCode}-${a.action}-${a.createdAt}`}
                        a={a}
                        onClick={() => openDetail(a)}
                      />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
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
      <span className="text-sm text-muted-foreground">{formatKstTime(a.createdAt)}</span>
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
