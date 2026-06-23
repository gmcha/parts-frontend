import { useRole } from "@/features/auth/hooks/useRole";

import { BranchDashboardPage } from "./BranchDashboardPage";
import { HqDashboardPage } from "./HqDashboardPage";

/**
 * 루트("/") 대시보드. 역할로 분기.
 * - 관리자(ADMIN): 본사 + 지점 통합 대시보드
 * - 지점(BRANCH): 지점 대시보드
 * - 그 외(본사): 본사 대시보드
 */
export function DashboardHome() {
  const { user, isAdmin, isBranch, isLoading } = useRole();

  // 세션 미확보(로딩/실패) 시 대시보드 렌더 보류 → 본사로 오분기 방지(가드가 리다이렉트 처리).
  if (isLoading || !user) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        불러오는 중…
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="flex flex-col gap-10">
        <div>
          <p className="text-sm text-muted-foreground">관리자 › 통합 대시보드</p>
          <h1 className="mt-1 text-2xl font-bold">통합 대시보드</h1>
        </div>
        <section className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 border-l-4 border-primary pl-2.5 text-base font-bold text-foreground">
            본사 현황
          </h2>
          <HqDashboardPage embedded />
        </section>
        <section className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 border-l-4 border-primary pl-2.5 text-base font-bold text-foreground">
            지점 현황
          </h2>
          <BranchDashboardPage embedded />
        </section>
      </div>
    );
  }

  return isBranch ? <BranchDashboardPage /> : <HqDashboardPage />;
}
