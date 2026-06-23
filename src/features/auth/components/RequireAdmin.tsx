import { Navigate, Outlet } from "react-router";

import { useRole } from "../hooks/useRole";

/**
 * 관리자 전용 라우트 가드. 사이드바 숨김(adminOnly)만으론 URL 직접 접근을 못 막으므로
 * 라우트 레벨에서도 검증한다. 비관리자는 홈으로 돌려보낸다.
 * (백엔드도 /api/users/** ADMIN 전용이라 방어가 이중으로 걸린다.)
 */
export function RequireAdmin() {
  const { isAdmin, isLoading } = useRole();

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        확인 중…
      </div>
    );
  }

  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
