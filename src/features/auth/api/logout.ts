import { useMutation } from "@tanstack/react-query";

/**
 * 로그아웃. Spring Security 표준 POST /logout 으로 게이트웨이(BFF) 세션을 끊는다.
 *
 * ⚠️ 반드시 브라우저 네비게이션(form submit)이어야 한다. XHR(axios)로 POST 하면
 * 게이트웨이의 302 → Keycloak end_session_endpoint 체인을 브라우저가 따라가지 못해
 * Keycloak SSO 세션 쿠키가 안 지워지고, 직후 재인증 시 조용히 다시 로그인된다.
 *
 * full navigation으로 보내야 게이트웨이 → Keycloak end_session → {baseUrl}/ 로 돌아오는
 * RP-initiated logout 전체 흐름이 브라우저에서 실행돼 SSO 세션까지 끊긴다.
 * (게이트웨이는 CSRF disabled라 _csrf 토큰 불필요. baseURL "/api"가 아닌 루트 /logout.)
 */
export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      const form = document.createElement("form");
      form.method = "POST";
      form.action = "/logout";
      document.body.appendChild(form);
      form.submit();
      // 폼 제출 = 페이지 언로드. 이후 코드는 도달하지 않지만, mutation을 pending으로
      // 남겨 언로드 전까지 "로그아웃 중…" 표시를 유지한다.
      await new Promise(() => {});
    },
  });
}
