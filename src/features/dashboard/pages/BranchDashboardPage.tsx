import { useState } from "react";
import { Link } from "react-router";

import { StatCard } from "@/components/common/StatCard";

import {
  activityBarsProps,
  MOCK_LOW_STOCK,
  useActivitySummary,
  useBranchTodos,
  useSoKpis,
} from "../api/dashboard";
import { ActivityBars } from "../components/ActivityBars";
import { TodoList } from "../components/TodoList";

// embedded: 관리자 통합 대시보드 안에 섹션으로 끼워질 때 자체 제목을 숨긴다.
export function BranchDashboardPage({ embedded = false }: { embedded?: boolean }) {
  const [tab, setTab] = useState<"PENDING_APPROVAL" | "DELAYED_ARRIVAL">("PENDING_APPROVAL");
  const { data: so } = useSoKpis();
  const { data: todos, isLoading: todosLoading } = useBranchTodos(tab);
  const { data: activity, isLoading: activityLoading } = useActivitySummary(7);

  return (
    <div className="flex flex-col gap-6">
      {!embedded && (
        <div>
          <p className="text-sm text-muted-foreground">지점 › 대시보드</p>
          <h1 className="mt-1 text-2xl font-bold">지점 대시보드</h1>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="부족 재고" value={MOCK_LOW_STOCK} unit="건" sub="안전재고 미만" danger />
        <StatCard
          label="지점 구매 승인 대기"
          value={so?.pendingBranchApprovalCount ?? "—"}
          unit="건"
        />
        <StatCard label="본사 구매 승인 대기" value={so?.pendingHqApprovalCount ?? "—"} unit="건" />
        <StatCard label="입고 처리 대기" value={so?.pendingArrivalCount ?? "—"} unit="건" />
        <StatCard label="최근 7일 입고" value={so?.recentReceivedCount ?? "—"} unit="건" />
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
          showBranch={false}
        />
        <ActivityBars {...activityBarsProps(activity, activityLoading)} blurred={activityLoading} />
      </div>

      <div className="flex justify-end gap-4 text-sm text-primary">
        <Link to="/stocks" className="hover:underline">
          재고 전체 보기
        </Link>
        <Link to="/sales-orders" className="hover:underline">
          주문 전체 보기
        </Link>
      </div>
    </div>
  );
}
