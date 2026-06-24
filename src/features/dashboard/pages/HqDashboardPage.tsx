import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { StatCard } from "@/components/common/StatCard";
import { useStockCounts } from "@/features/inventory/api/stocks";

import {
  activityBarsProps,
  type HqTodoTab,
  useActivitySummary,
  useHqTodos,
  usePoStats,
} from "../api/dashboard";
import { ActivityBars } from "../components/ActivityBars";
import { TodoList } from "../components/TodoList";

// embedded: 관리자 통합 대시보드 안에 섹션으로 끼워질 때 자체 제목을 숨긴다.
export function HqDashboardPage({ embedded = false }: { embedded?: boolean }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<HqTodoTab>("PURCHASE_APPROVAL");
  const { data: po } = usePoStats();
  const { data: stockCounts } = useStockCounts();
  const { data: todos, isLoading: todosLoading } = useHqTodos(tab);
  const { data: activity, isLoading: activityLoading } = useActivitySummary(7);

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
        <StatCard label="판매 승인 대기" value={po?.pendingCount ?? "—"} />
        <StatCard label="최근 7일 판매 거절" value={po?.pendingCount ?? "—"} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TodoList
          totalCount={(po?.activeCount ?? 0) + (po?.expectedArrivalCount ?? 0)}
          tabs={[
            { key: "PURCHASE_APPROVAL", label: "지점 구매 승인", count: po?.activeCount ?? 0 },
            { key: "RECEIVING_PENDING", label: "입고 처리", count: po?.expectedArrivalCount ?? 0 },
          ]}
          activeKey={tab}
          onTab={(k) => setTab(k as HqTodoTab)}
          items={todos?.items ?? []}
          loading={todosLoading}
          onItemClick={(no) => navigate(`/purchase-orders/${no}`)}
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
