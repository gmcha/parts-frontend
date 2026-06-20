import { useRole } from "@/features/auth/hooks/useRole";

import { BranchDashboardPage } from "./BranchDashboardPage";
import { HqDashboardPage } from "./HqDashboardPage";

/** 루트("/") 대시보드. 역할로 본사/지점 분기 (BRANCH → 지점, 그 외 → 본사). */
export function DashboardHome() {
  const { isBranch, isLoading } = useRole();

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        불러오는 중…
      </div>
    );
  }

  return isBranch ? <BranchDashboardPage /> : <HqDashboardPage />;
}
