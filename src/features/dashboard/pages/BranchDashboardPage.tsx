import { useState } from "react";
import { useNavigate } from "react-router";

import { StatCard } from "@/components/common/StatCard";
import { useSession } from "@/features/auth/api/session";
import { useRole } from "@/features/auth/hooks/useRole";
import { type StockScope, useStockCounts } from "@/features/inventory/api/stocks";

import {
  activityBarsProps,
  type BranchTodoTab,
  useActivitySummary,
  useBranchTodos,
  useSoKpis,
} from "../api/dashboard";
import { ActivityBars } from "../components/ActivityBars";
import { TodoList } from "../components/TodoList";

// embedded: 관리자 통합 대시보드 안에 섹션으로 끼워질 때 자체 제목을 숨긴다.
// warehouseCode: 관리자가 창고(=지점) 드랍다운으로 선택한 조회 대상. 미지정이면 호출자 소속 기준.
// stockScope: 관리자 '전체 지점'일 때 BRANCH 전달 → 재고 집계를 지점 전체로 한정(전사 아님).
//   지점 유저 단독 화면은 미전달(자기 창고 기준).
export function BranchDashboardPage({
  embedded = false,
  warehouseCode,
  stockScope,
}: {
  embedded?: boolean;
  warehouseCode?: string;
  stockScope?: StockScope;
}) {
  const navigate = useNavigate();
  // 지점 스태프(BRANCH+STAFF)는 할 일 탭을 '입고 처리'만 본다. 매니저·관리자는 전부.
  // 역할 명명이 BRANCH_STAFF 또는 (tenancyType=BRANCH + STAFF) 둘 다 가능해 모두 수용한다.
  const { data: sessionUser } = useSession();
  // 지점 관리(소속 작업 이력)는 매니저·관리자만 → 그래프의 지점 관리 버튼·막대 클릭도 그들에게만.
  const { isManager, isAdmin } = useRole();
  const canViewBranch = isManager || isAdmin;
  const sessionRole = sessionUser?.role ?? "";
  const isBranchStaff =
    sessionRole === "BRANCH_STAFF" ||
    (sessionUser?.tenancyType === "BRANCH" && sessionRole === "STAFF");
  const [tab, setTab] = useState<BranchTodoTab>("PENDING_APPROVAL");
  // 스태프는 입고 처리 탭만 있으므로 항상 입고 처리로 강제.
  const activeTab: BranchTodoTab = isBranchStaff ? "DELAYED_ARRIVAL" : tab;
  // 관리자 전체 지점은 warehouseCode="ALL"(so/todos는 ADMIN 미지정 시 400이라 ALL로 전달).
  const isAll = warehouseCode === "ALL";
  const { data: so } = useSoKpis(warehouseCode);
  const { data: todos, isLoading: todosLoading } = useBranchTodos(activeTab, 7, warehouseCode);
  // 전체(ALL)면 scope=BRANCH로 지점 전체 활동 합산, 특정 창고면 그 창고, 지점 유저 단독은 본인 소속.
  const { data: activity, isLoading: activityLoading } = useActivitySummary(
    7,
    isAll ? undefined : warehouseCode,
    isAll ? stockScope : undefined,
  );
  // 재고는 /stocks/counts가 ALL 대신 scope 사용 → 전체(ALL·미지정)면 scope, 특정이면 warehouseCode.
  const aggregate = isAll || !warehouseCode;
  const { data: stockCounts } = useStockCounts(
    aggregate ? undefined : warehouseCode,
    aggregate ? stockScope : undefined,
  );

  return (
    <div className="flex flex-col gap-6">
      {!embedded && (
        <div>
          <p className="text-sm text-muted-foreground">대시보드</p>
          <h1 className="mt-1 text-2xl font-bold">지점 대시보드</h1>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="부족 재고"
          value={stockCounts?.shortage ?? "—"}
          unit="건"
          sub="안전재고 미만"
          danger
          onClick={() => navigate("/stocks?status=SHORTAGE")}
        />
        <StatCard
          label="지점 구매 승인 대기"
          value={so?.pendingBranchApprovalCount ?? "—"}
          unit="건"
          // 승인은 지점 매니저 전용 — 직원은 보이되 클릭 불가(표시 전용).
          onClick={
            isBranchStaff ? undefined : () => navigate("/mypage/todos?focus=PENDING_APPROVAL")
          }
        />
        <StatCard label="본사 구매 승인 대기" value={so?.pendingHqApprovalCount ?? "—"} unit="건" />
        <StatCard
          label="입고 처리 대기"
          value={so?.pendingArrivalCount ?? "—"}
          unit="건"
          onClick={() => navigate("/mypage/todos?focus=DELAYED_ARRIVAL")}
        />
        <StatCard label="최근 7일 입고" value={so?.recentReceivedCount ?? "—"} unit="건" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <TodoList
            totalCount={
              isBranchStaff ? (todos?.delayedArrivalCount ?? 0) : (todos?.totalCount ?? 0)
            }
            tabs={
              isBranchStaff
                ? [
                    {
                      key: "DELAYED_ARRIVAL",
                      label: "입고 처리",
                      count: todos?.delayedArrivalCount ?? 0,
                    },
                  ]
                : [
                    {
                      key: "PENDING_APPROVAL",
                      label: "지점 구매 승인",
                      count: todos?.pendingApprovalCount ?? 0,
                    },
                    {
                      key: "DELAYED_ARRIVAL",
                      label: "입고 처리",
                      count: todos?.delayedArrivalCount ?? 0,
                    },
                  ]
            }
            activeKey={activeTab}
            onTab={(k) => setTab(k as BranchTodoTab)}
            items={todos?.items ?? []}
            loading={todosLoading}
            showBranch={false}
            maxItems={5}
            seeAllTo={`/mypage/todos?focus=${activeTab}`}
            onItemClick={(no) => navigate(`/purchase-orders/requests/${no}`)}
          />
        </div>
        <ActivityBars
          {...activityBarsProps(activity, activityLoading)}
          blurred={activityLoading}
          seeAllTo={canViewBranch ? "/branch-activities" : undefined}
          onSelectDate={
            canViewBranch
              ? (date) => navigate(`/branch-activities?from=${date}&to=${date}`)
              : undefined
          }
        />
      </div>
    </div>
  );
}
