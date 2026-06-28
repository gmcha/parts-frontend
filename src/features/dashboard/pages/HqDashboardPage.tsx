import { useState } from "react";
import { useNavigate } from "react-router";

import { StatCard } from "@/components/common/StatCard";
import { useSession } from "@/features/auth/api/session";
import { useRole } from "@/features/auth/hooks/useRole";
import { useStockCounts } from "@/features/inventory/api/stocks";

import {
  activityBarsProps,
  type HqTodoTab,
  useActivitySummary,
  useHqSalesTodos,
  useHqTodos,
  usePoStats,
  useSoStats,
} from "../api/dashboard";
import { ActivityBars } from "../components/ActivityBars";
import { TodoList } from "../components/TodoList";

// 본사 할 일 탭: 구매 승인·입고 처리(PO 연동) + 판매 승인(SO 연동).
type HqTodoUiTab = HqTodoTab | "SALES_APPROVAL";

// embedded: 관리자 통합 대시보드 안에 섹션으로 끼워질 때 자체 제목을 숨긴다.
// warehouseCode: 본사 창고 드롭다운으로 선택한 재고 집계 대상. 미지정이면 전사.
export function HqDashboardPage({
  embedded = false,
  warehouseCode,
}: {
  embedded?: boolean;
  warehouseCode?: string;
}) {
  const navigate = useNavigate();
  // 본사 스태프(HQ+STAFF)는 할 일 탭을 '입고 처리'만 본다. 매니저·관리자는 전부.
  // 역할 명명이 HQ_STAFF 또는 (tenancyType=HQ + STAFF) 둘 다 가능해 모두 수용한다.
  const { data: sessionUser } = useSession();
  // 지점 관리(소속 작업 이력)는 매니저·관리자만 → 그래프의 지점 관리 버튼·막대 클릭도 그들에게만.
  const { isManager, isAdmin } = useRole();
  const canViewBranch = isManager || isAdmin;
  const sessionRole = sessionUser?.role ?? "";
  const isHqStaff =
    sessionRole === "HQ_STAFF" || (sessionUser?.tenancyType === "HQ" && sessionRole === "STAFF");
  const [tab, setTab] = useState<HqTodoUiTab>("PURCHASE_APPROVAL");
  // 스태프는 다른 탭이 없으므로 항상 입고 처리로 강제.
  const activeTab: HqTodoUiTab = isHqStaff ? "RECEIVING_PENDING" : tab;
  // 본사 KPI·할 일 모두 선택 창고 기준(전체=warehouseCode 미지정 → 백엔드 전역 집계).
  const { data: po } = usePoStats(warehouseCode);
  const { data: so } = useSoStats(warehouseCode);
  // 재고만 전체 시 scope=HQ로 한정(전사 아님). 특정 창고면 warehouseCode만.
  const { data: stockCounts } = useStockCounts(warehouseCode, warehouseCode ? undefined : "HQ");
  // PO 할 일 한 호출이 두 탭 카운트를 함께 주므로, 판매 탭일 때도 PURCHASE_APPROVAL로 카운트를 받아둔다.
  const isSales = activeTab === "SALES_APPROVAL";
  const poTab: HqTodoTab =
    activeTab === "RECEIVING_PENDING" ? "RECEIVING_PENDING" : "PURCHASE_APPROVAL";
  const { data: poTodos, isLoading: poLoading } = useHqTodos(poTab, 8, warehouseCode);
  const { data: salesTodos, isLoading: salesLoading } = useHqSalesTodos(8, warehouseCode);
  // 전체면 scope=HQ로 본사 전체 활동 합산, 특정 창고면 그 창고.
  const { data: activity, isLoading: activityLoading } = useActivitySummary(
    7,
    warehouseCode,
    warehouseCode ? undefined : "HQ",
  );

  const purchaseApprovalCount = poTodos?.purchaseApprovalCount ?? 0;
  const receivingPendingCount = poTodos?.receivingPendingCount ?? 0;
  const salesApprovalCount = salesTodos?.branchApprovalCount ?? 0;
  const todoItems = isSales ? salesTodos?.items : poTodos?.items;
  const todoLoading = isSales ? salesLoading : poLoading;

  return (
    <div className="flex flex-col gap-6">
      {!embedded && (
        <div>
          <p className="text-sm text-muted-foreground">대시보드</p>
          <h1 className="mt-1 text-2xl font-bold">본사 대시보드</h1>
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
          label="구매 승인 대기"
          value={po?.pendingCount ?? "—"}
          unit="건"
          // 승인은 본사 매니저 전용 — 직원은 보이되 클릭 불가(표시 전용).
          onClick={isHqStaff ? undefined : () => navigate("/mypage/todos?focus=PURCHASE_APPROVAL")}
        />
        <StatCard
          label="입고 처리 대기"
          value={po?.expectedArrivalCount ?? "—"}
          unit="건"
          onClick={() => navigate("/mypage/todos?focus=RECEIVING_PENDING")}
        />
        {/* 판매(SO) 지표는 창고별 집계가 아니라 전사 기준 → 특정 창고 선택 시 숨김(전체 본사에서만 노출) */}
        {!warehouseCode && (
          <>
            <StatCard
              label="판매 승인 대기"
              value={so?.pendingApprovalCount ?? "—"}
              unit="건"
              // 판매 승인도 매니저 전용 — 직원은 표시 전용.
              onClick={isHqStaff ? undefined : () => navigate("/mypage/todos?focus=SALES_APPROVAL")}
            />
            <StatCard label="최근 7일 판매 거절" value={so?.recentRejectedCount ?? "—"} unit="건" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <TodoList
            totalCount={
              isHqStaff
                ? receivingPendingCount
                : purchaseApprovalCount + receivingPendingCount + salesApprovalCount
            }
            tabs={
              isHqStaff
                ? [{ key: "RECEIVING_PENDING", label: "입고 처리", count: receivingPendingCount }]
                : [
                    {
                      key: "PURCHASE_APPROVAL",
                      label: "구매 승인",
                      count: purchaseApprovalCount,
                    },
                    {
                      key: "RECEIVING_PENDING",
                      label: "입고 처리",
                      count: receivingPendingCount,
                    },
                    { key: "SALES_APPROVAL", label: "판매 승인", count: salesApprovalCount },
                  ]
            }
            activeKey={activeTab}
            onTab={(k) => setTab(k as HqTodoUiTab)}
            items={todoItems ?? []}
            loading={todoLoading}
            maxItems={5}
            seeAllTo={`/mypage/todos?focus=${activeTab}`}
            onItemClick={(no) =>
              navigate(isSales ? `/sales-orders/${no}` : `/purchase-orders/${no}`)
            }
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
