import { useEffect } from "react";
import { Outlet } from "react-router";

import { LOGIN_URL } from "@/lib/axios";

import { useSession } from "../api/session";
import { ForcedPasswordChange } from "./ForcedPasswordChange";

/**
 * 인증 가드. 로그인 안 된 유저는 보호 라우트에 못 들어온다.
 * - 확인 중: 로딩 화면 (보호 콘텐츠 절대 노출 안 함)
 * - 비로그인(401 등): 즉시 Keycloak 로그인으로 리다이렉트
 * - 로그인: 자식 라우트 렌더
 *
 * 비로그인 시 axios 401 인터셉터도 같은 곳으로 보내지만, 가드에서 한 번 더
 * 명시적으로 막아 인터셉터에 의존하지 않게 한다. (둘 다 같은 URL이라 안전)
 */
export function RequireAuth() {
  const { data: user, isLoading, isError } = useSession();

  useEffect(() => {
    if (isError) {
      window.location.href = LOGIN_URL;
    }
  }, [isError]);

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        인증 확인 중…
      </div>
    );
  }

  // 비로그인 → 리다이렉트가 걸리는 동안 빈 화면 유지 (보호 콘텐츠 노출 방지)
  if (!user) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        로그인 페이지로 이동 중…
      </div>
    );
  }

  // PENDING(첫 로그인) → 강제 비밀번호 변경. 다른 보호 라우트 전부 차단(AU-02 강제모드).
  if (user.status === "PENDING") {
    return <ForcedPasswordChange />;
  }

  return <Outlet />;
}
