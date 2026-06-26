import { Navigate, Outlet } from "react-router";

import { useRole } from "../hooks/useRole";

/**
 * 매니저(지점/본사) 전용 라우트 가드. 사이드바 숨김만으론 URL 직접 접근을 못 막으므로
 * 라우트 레벨에서도 검증한다. 비매니저는 홈으로 돌려보낸다.
 * (백엔드 /api/activities/branch는 호출자 소속으로 스코프되므로 데이터 누수는 없고, 화면 노출만 제한.)
 */
export function RequireManager() {
  const { isManager, isAdmin, isLoading } = useRole();

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        확인 중…
      </div>
    );
  }

  return isManager || isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
