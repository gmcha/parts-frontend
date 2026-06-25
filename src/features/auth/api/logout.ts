import { useMutation } from "@tanstack/react-query";

// 비번 변경(kc_action) 흐름 진입 직전 set, 복귀 후 강제 로그아웃 트리거에 쓰는 세션 플래그.
// sessionStorage라 Keycloak 왕복(같은 탭) 뒤에도 살아있고, 탭 닫으면 사라진다.
const PW_CHANGE_FLAG = "pwChangePending";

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
export function submitLogout() {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = "/logout";
  document.body.appendChild(form);
  form.submit();
}

// 비번 변경 화면으로 보내기 직전 호출 — 복귀 후 로그아웃을 예약한다.
export function markPasswordChangePending() {
  sessionStorage.setItem(PW_CHANGE_FLAG, "1");
}

/**
 * 비번 변경 흐름에서 돌아왔으면(플래그 존재) 강제 로그아웃 → 새 비번으로 재로그인 유도.
 * 앱 부팅 때 1회 호출. Keycloak이 UPDATE_PASSWORD 후 SSO 세션을 안 끊으므로 앱이 끊는다.
 */
export function logoutIfPasswordChanged() {
  if (sessionStorage.getItem(PW_CHANGE_FLAG)) {
    sessionStorage.removeItem(PW_CHANGE_FLAG);
    submitLogout();
  }
}

export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      submitLogout();
      // 폼 제출 = 페이지 언로드. 이후 코드는 도달하지 않지만, mutation을 pending으로
      // 남겨 언로드 전까지 "로그아웃 중…" 표시를 유지한다.
      await new Promise(() => {});
    },
  });
}
