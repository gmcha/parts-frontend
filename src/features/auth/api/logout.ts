import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { queryClient } from "@/lib/query-client";

/**
 * 로그아웃. Spring Security 표준 POST /logout 으로 서버 세션을 끊는다.
 * (CSRF는 axios 기본 XSRF-TOKEN 쿠키 → X-XSRF-TOKEN 헤더로 자동 동봉)
 *
 * 성공/실패와 무관하게 클라이언트 캐시를 비우고 하드 네비게이션으로 초기화한다.
 * "/"로 보내면 RequireAuth 가드가 다시 세션을 확인하고, 비로그인이므로 Keycloak으로 보낸다.
 */
export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      // 로그아웃은 게이트웨이 루트의 /logout (api baseURL "/api"가 아님) → baseURL 우회
      await api.post("/logout", null, { baseURL: "" });
    },
    onSettled: () => {
      queryClient.clear();
      window.location.href = "/";
    },
  });
}
