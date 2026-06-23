import { useState } from "react";
import { Link } from "react-router";

import { StatCard } from "@/components/common/StatCard";

import {
  type HqTodoTab,
  MOCK_ACTIVITY_7D,
  MOCK_ACTIVITY_TOTAL,
  MOCK_LOW_STOCK,
  useHqTodos,
  usePoStats,
} from "../api/dashboard";
import { ActivityBars } from "../components/ActivityBars";
import { TodoList } from "../components/TodoList";

// embedded: 관리자 통합 대시보드 안에 섹션으로 끼워질 때 자체 제목을 숨긴다.
export function HqDashboardPage({ embedded = false }: { embedded?: boolean }) {
  const [tab, setTab] = useState<HqTodoTab>("PENDING_APPROVAL");
  const { data: po } = usePoStats();
  const { data: todos, isLoading: todosLoading } = useHqTodos(tab);

  return (
    <div className="flex flex-col gap-6">
      {!embedded && (
        <div>
          <p className="text-sm text-muted-foreground">본사 › 대시보드</p>
          <h1 className="mt-1 text-2xl font-bold">본사 대시보드</h1>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="부족 재고" value={MOCK_LOW_STOCK} sub="안전재고 미만" danger />
        <StatCard label="진행 중인 구매 PO" value={po?.activeCount ?? "—"} />
        <StatCard label="도착 예정 PO" value={po?.expectedArrivalCount ?? "—"} />
        <StatCard label="승인 대기 발주" value={po?.pendingCount ?? "—"} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TodoList
          totalCount={todos?.totalCount ?? 0}
          pendingCount={todos?.pendingApprovalCount ?? 0}
          delayedCount={todos?.delayedArrivalCount ?? 0}
          tab={tab}
          onTab={setTab}
          items={todos?.items ?? []}
          loading={todosLoading}
        />
        <ActivityBars data={MOCK_ACTIVITY_7D} total={MOCK_ACTIVITY_TOTAL} />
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
