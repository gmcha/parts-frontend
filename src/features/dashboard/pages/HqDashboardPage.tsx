import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { StatCard } from "@/components/common/StatCard";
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
export function HqDashboardPage({ embedded = false }: { embedded?: boolean }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<HqTodoUiTab>("PURCHASE_APPROVAL");
  const { data: po } = usePoStats();
  const { data: so } = useSoStats();
  const { data: stockCounts } = useStockCounts();
  // PO 할 일 한 호출이 두 탭 카운트를 함께 주므로, 판매 탭일 때도 PURCHASE_APPROVAL로 카운트를 받아둔다.
  const isSales = tab === "SALES_APPROVAL";
  const poTab: HqTodoTab = tab === "RECEIVING_PENDING" ? "RECEIVING_PENDING" : "PURCHASE_APPROVAL";
  const { data: poTodos, isLoading: poLoading } = useHqTodos(poTab);
  const { data: salesTodos, isLoading: salesLoading } = useHqSalesTodos();
  const { data: activity, isLoading: activityLoading } = useActivitySummary(7);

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
          sub="안전재고 미만"
          danger
          onClick={() => navigate("/stocks?status=SHORTAGE")}
        />
        <StatCard label="구매 승인 대기" value={po?.pendingCount ?? "—"} />
        <StatCard label="입고 처리 대기" value={po?.expectedArrivalCount ?? "—"} />
        <StatCard label="판매 승인 대기" value={so?.pendingApprovalCount ?? "—"} />
        <StatCard label="최근 7일 판매 거절" value={so?.recentRejectedCount ?? "—"} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TodoList
          totalCount={purchaseApprovalCount + receivingPendingCount + salesApprovalCount}
          tabs={[
            { key: "PURCHASE_APPROVAL", label: "구매 승인", count: purchaseApprovalCount },
            { key: "RECEIVING_PENDING", label: "입고 처리", count: receivingPendingCount },
            { key: "SALES_APPROVAL", label: "판매 승인", count: salesApprovalCount },
          ]}
          activeKey={tab}
          onTab={(k) => setTab(k as HqTodoUiTab)}
          items={todoItems ?? []}
          loading={todoLoading}
          onItemClick={(no) => navigate(isSales ? `/sales-orders/${no}` : `/purchase-orders/${no}`)}
        />
        <ActivityBars {...activityBarsProps(activity, activityLoading)} blurred={activityLoading} />
      </div>

      <div className="flex justify-end gap-4 text-sm text-primary">
        <Link to="/stocks" className="hover:underline">
          재고 전체 보기
        </Link>
        <Link to="/purchase-orders" className="hover:underline">
          구매 발주 전체 보기
        </Link>
        <Link to="/sales-orders" className="hover:underline">
          지점 주문 전체 보기
        </Link>
      </div>
    </div>
  );
}
