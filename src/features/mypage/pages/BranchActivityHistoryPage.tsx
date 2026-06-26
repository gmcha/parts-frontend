import { useCallback, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { type AdminScope, AdminWarehouseTabs } from "@/components/common/AdminWarehouseTabs";
import { Button } from "@/components/ui/button";
import { useRole } from "@/features/auth/hooks/useRole";
import { useWarehouses } from "@/features/inventory/api/warehouses";
import { formatKstTime, groupByKstDate } from "@/lib/datetime";

import {
  ACTION_LABEL,
  type Activity,
  activityDetailPath,
  BRANCH_CATEGORIES,
  type BranchActivityFilter,
  CATEGORY_BADGE,
  CATEGORY_LABEL,
  HQ_CATEGORIES,
  useBranchActivityHistory,
} from "../api/activities";
import { ActivityDateHeader } from "../components/ActivityDateHeader";

const DASH = "—";
const todayStr = () => new Date().toLocaleDateString("sv-SE");
const daysAgoStr = (d: number) => new Date(Date.now() - d * 86_400_000).toLocaleDateString("sv-SE");

const fieldClass =
  "h-9 rounded-md border border-border/60 bg-transparent px-3 text-sm outline-none focus:border-primary";

// 헤더와 행이 동일 템플릿을 써야 정렬된다.
// 매니저: 시각 | 구분 | 작업자 | 작업번호 | 품목 | 종류 | 총합
const COL_TEMPLATE = "grid-cols-[5rem_7rem_7rem_minmax(7rem,10rem)_minmax(7rem,1fr)_4rem_5rem]";
// 관리자: 여러 창고를 한 목록에서 보므로 지점명·창고코드 컬럼을 더한다.
const COL_TEMPLATE_ADMIN =
  "grid-cols-[5rem_7rem_5rem_minmax(6rem,9rem)_7rem_minmax(6rem,8rem)_minmax(6rem,1fr)_4rem_5rem]";

// 행 클릭 → 상세(MyActivityDetailPage 재사용) 시 브레드크럼·뒤로가기를 지점 관리로.
const BRANCH_NAV = {
  backTo: "/branch-activities",
  crumbs: [
    { label: "업무" },
    { label: "지점 관리" },
    { label: "지점 작업 이력", to: "/branch-activities" },
  ],
};

export function BranchActivityHistoryPage() {
  const { isAdmin, isBranch, isHq, isManager } = useRole();
  const navigate = useNavigate();
  // 관리자: 본사/지점 통합·특정 창고(탭). 본사 매니저: 본사 전체(통합)만(탭 없음, 지점 불가). 지점 매니저: 자기 지점.
  const isHqManager = isHq && isManager;
  // 여러 창고를 한 목록에서 보는 경우(관리자·본사 매니저) 창고코드/지점명 열 + 이름 매핑.
  const showWarehouse = isAdmin || isHqManager;
  // AdminWarehouseTabs와 같은 ["warehouses"] 쿼리 공유(중복 호출 없음) + 필요한 역할만 조회.
  const { data: warehouses } = useWarehouses(showWarehouse);
  // 관리자는 임의 창고를 보므로 전체 구분, 지점 매니저는 지점이 만드는 구분만.
  const categoryOptions = [
    { value: "ALL", label: "전체" },
    ...(isAdmin || !isBranch ? HQ_CATEGORIES : BRANCH_CATEGORIES).map((c) => ({
      value: c,
      label: CATEGORY_LABEL[c] ?? c,
    })),
  ];

  // 관리자: 본사/지점 탭 + 창고 드롭다운(전체=통합). 대시보드 AdminWarehouseTabs 재사용.
  // warehouse 있으면 그 지점(warehouseCode), 없으면(전체) tab으로 소속 통합(scope).
  const [adminSel, setAdminSel] = useState<{ warehouseCode?: string; scope?: string }>();
  // AdminWarehouseTabs effect가 onChange를 의존 → 인라인이면 매 렌더 재실행(무한 루프)이라 안정 식별자로.
  const handleScopeChange = useCallback((s: AdminScope) => {
    setAdminSel(
      s.warehouse
        ? { warehouseCode: s.warehouse.code }
        : { scope: s.tab === "HQ" ? "HQ" : "BRANCH" },
    );
  }, []);

  // 대시보드 활동 그래프 막대 클릭 → ?from=&to= 로 넘어오면 그 날짜로 시작.
  const [searchParams] = useSearchParams();
  const paramFrom = searchParams.get("from") || daysAgoStr(29);
  const paramTo = searchParams.get("to") || todayStr();

  const [category, setCategory] = useState("ALL");
  const [from, setFrom] = useState(paramFrom);
  const [to, setTo] = useState(paramTo);
  const [applied, setApplied] = useState<BranchActivityFilter>(() => ({
    from: paramFrom,
    to: paramTo,
  }));

  // 창고/통합 선택은 즉시 반영(applied 밖), 구분·기간은 조회 버튼. 관리자는 선택 확정 후에만 조회.
  const filter: BranchActivityFilter = {
    ...applied,
    // 관리자·본사 매니저는 드롭다운 선택(전체=통합 scope / 특정 창고=warehouseCode). 지점은 백엔드가 자기 소속으로.
    warehouseCode: showWarehouse ? adminSel?.warehouseCode : undefined,
    scope: showWarehouse ? adminSel?.scope : undefined,
  };
  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useBranchActivityHistory(filter, 20, !showWarehouse || adminSel != null);

  const groups = data?.pages.flatMap((p) => p.content) ?? [];
  const colTemplate = showWarehouse ? COL_TEMPLATE_ADMIN : COL_TEMPLATE;
  // 창고코드 → 지점명 매핑(관리자 통합/지점 조회 시 행마다 어느 창고인지 표시).
  const nameByCode = new Map((warehouses ?? []).map((w) => [w.code, w.name] as const));

  const apply = () =>
    setApplied({
      category: category === "ALL" ? undefined : category,
      from: from || undefined,
      to: to || undefined,
    });

  const reset = () => {
    setCategory("ALL");
    setFrom(daysAgoStr(29));
    setTo(todayStr());
    setApplied({ from: daysAgoStr(29), to: todayStr() });
  };

  // 작업번호에 맞는 도메인 상세로(구매/판매 등). 전용 상세 없는 종류만 일반 활동 상세로 폴백.
  const openDetail = (a: Activity) => {
    const path = activityDetailPath(a, isBranch);
    if (path) {
      navigate(path, {
        state: {
          soNavFrom: { path: "/branch-activities" },
        },
      });
    } else {
      navigate("/mypage/activities/detail", { state: { activity: a, nav: BRANCH_NAV } });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div>
        <p className="text-sm text-muted-foreground">업무 › 지점 관리 › 지점 작업 이력</p>
        <h1 className="mt-1 text-2xl font-bold">지점 작업 이력</h1>
      </div>

      {showWarehouse && (
        <AdminWarehouseTabs
          allowAllOption
          lockTab={isHqManager ? "HQ" : undefined}
          onChange={handleScopeChange}
        />
      )}

      {/* 필터 */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border/40 p-4">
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
          className={`grid ${colTemplate} gap-4 border-b bg-muted/40 px-6 py-2.5 text-xs font-medium text-muted-foreground`}
        >
          <span>시각</span>
          <span>구분</span>
          <span>작업자</span>
          {showWarehouse && <span>지점명</span>}
          {showWarehouse && <span>창고코드</span>}
          <span>작업번호 / 주문번호</span>
          <span>품목</span>
          <span className="text-right">종류</span>
          <span className="text-right">총합</span>
        </div>

        <div className="divide-y">
          {isLoading || (showWarehouse && adminSel == null) ? (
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
                      key={
                        a.items[0]?.activityId ??
                        `${a.targetCode}-${a.action}-${a.actorEmployeeNumber}-${a.createdAt}`
                      }
                      a={a}
                      colTemplate={colTemplate}
                      showWarehouse={showWarehouse}
                      warehouseName={nameByCode.get(a.tenancyCode)}
                      onClick={() => openDetail(a)}
                    />
                  ))}
                </div>
              </div>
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

function ActivityRow({
  a,
  colTemplate,
  showWarehouse,
  warehouseName,
  onClick,
}: {
  a: Activity;
  colTemplate: string;
  showWarehouse: boolean;
  warehouseName?: string;
  onClick: () => void;
}) {
  const items = a.items.filter((it) => it.itemName || it.itemSku);
  const repItem = items.length > 0 ? (items[0].itemName ?? items[0].itemSku ?? DASH) : DASH;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`grid ${colTemplate} w-full items-center gap-4 px-6 py-3 text-left transition-colors hover:bg-muted/40`}
    >
      <span className="text-sm text-muted-foreground">{formatKstTime(a.createdAt)}</span>
      <span>
        <span
          className={`rounded-md px-2 py-0.5 text-xs font-medium ${CATEGORY_BADGE[a.category] ?? "bg-muted text-muted-foreground"}`}
        >
          {ACTION_LABEL[a.action] ?? a.action}
        </span>
      </span>
      <span className="truncate text-sm">{a.actorName}</span>
      {showWarehouse && <span className="truncate text-sm">{warehouseName ?? DASH}</span>}
      {showWarehouse && (
        <span className="truncate font-mono text-sm text-muted-foreground">{a.tenancyCode}</span>
      )}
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
