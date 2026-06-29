import { Navigate, Outlet } from "react-router";

import { useRole } from "../hooks/useRole";
import { type Action, can } from "../permissions";

/**
 * 액션 기반 범용 라우트 가드. 역할마다 가드 컴포넌트를 따로 만들지 않고,
 * 보호할 "능력(Action)"만 넘기면 permissions.ts의 can()이 판정한다.
 * 사이드바 숨김만으론 URL 직접 접근을 못 막으므로 라우트 레벨에서도 검증한다.
 * (백엔드 @PreAuthorize가 진짜 방어선이고, 이건 클라이언트 빠른 차단/UX용.)
 */
export function Require({ action }: { action: Action }) {
  const flags = useRole();

  if (flags.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        확인 중…
      </div>
    );
  }

  return can(flags, action) ? <Outlet /> : <Navigate to="/" replace />;
}
