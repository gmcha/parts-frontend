import { useRole } from "@/features/auth/hooks/useRole";

import { BranchDashboardPage } from "./BranchDashboardPage";
import { HqDashboardPage } from "./HqDashboardPage";

/** 루트("/") 대시보드. 역할로 본사/지점 분기 (BRANCH → 지점, 그 외 → 본사). */
export function DashboardHome() {
  const { user, isBranch, isLoading } = useRole();

  // 세션 미확보(로딩/실패) 시 대시보드 렌더 보류 → 본사로 오분기 방지(가드가 리다이렉트 처리).
  if (isLoading || !user) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        불러오는 중…
      </div>
    );
  }

  return isBranch ? <BranchDashboardPage /> : <HqDashboardPage />;
}
