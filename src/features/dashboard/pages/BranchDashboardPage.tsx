import { useState } from "react";
import { Link } from "react-router";

import { StatCard } from "@/components/common/StatCard";

import { MOCK_ACTIVITY_7D, MOCK_ACTIVITY_TOTAL, MOCK_LOW_STOCK, useSoKpis } from "../api/dashboard";
import { ActivityBars } from "../components/ActivityBars";
import { type TodoItem, TodoList } from "../components/TodoList";

// 지점 할 일: 백엔드에 지점 전용 todos 엔드포인트가 없어 임시 목업.
//   TODO: GET /api/dashboard/branch/todos 생기면 교체.
const MOCK_BRANCH_TODOS: TodoItem[] = [
  {
    requestNo: "REQ-2026-0451",
    branchName: null,
    itemSummary: "엔진오일 필터 외 4건",
    quantity: 240,
    waitLabel: "D+1",
    isDelayed: true,
  },
  {
    requestNo: "REQ-2026-0449",
    branchName: null,
    itemSummary: "배터리 12V 80Ah",
    quantity: 40,
    waitLabel: "D+1",
    isDelayed: true,
  },
  {
    requestNo: "REQ-2026-0448",
    branchName: null,
    itemSummary: "브레이크 패드 세트 외 2건",
    quantity: 120,
    waitLabel: "오늘 12:08",
    isDelayed: false,
  },
  {
    requestNo: "REQ-2026-0446",
    branchName: null,
    itemSummary: "쇼크옵서버 (후륜)",
    quantity: 60,
    waitLabel: "오늘 09:51",
    isDelayed: false,
  },
];

export function BranchDashboardPage() {
  const [tab, setTab] = useState<"PENDING_APPROVAL" | "DELAYED_ARRIVAL">("PENDING_APPROVAL");
  const { data: so } = useSoKpis();

  // 탭 기준 필터 (DELAYED_ARRIVAL = 지연분, PENDING_APPROVAL = 그 외).
  const pendingCount = MOCK_BRANCH_TODOS.filter((t) => !t.isDelayed).length;
  const delayedCount = MOCK_BRANCH_TODOS.filter((t) => t.isDelayed).length;
  const items = MOCK_BRANCH_TODOS.filter((t) =>
    tab === "DELAYED_ARRIVAL" ? t.isDelayed : !t.isDelayed,
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">지점 › 대시보드</p>
        <h1 className="mt-1 text-2xl font-bold">지점 대시보드</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="부족 재고" value={MOCK_LOW_STOCK} sub="안전재고 미만" danger />
        <StatCard label="진행 중인 구매 SO" value={so?.totalActiveCount ?? "—"} />
        <StatCard label="승인 대기 발주" value={so?.pendingApprovalCount ?? "—"} />
        <StatCard label="도착 예정 SO" value="—" sub="집계 준비 중" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TodoList
          totalCount={MOCK_BRANCH_TODOS.length}
          pendingCount={pendingCount}
          delayedCount={delayedCount}
          tab={tab}
          onTab={setTab}
          items={items}
          showBranch={false}
        />
        {/* 지점은 전사 활동 집계 접근 제한 → 블러 처리(목업) */}
        <ActivityBars data={MOCK_ACTIVITY_7D} total={MOCK_ACTIVITY_TOTAL} blurred />
      </div>

      <div className="flex justify-end gap-4 text-sm text-primary">
        <Link to="/items" className="hover:underline">
          재고 전체 보기
        </Link>
        <Link to="/sales-orders" className="hover:underline">
          주문 전체 보기
        </Link>
      </div>
    </div>
  );
}
