import axios, { AxiosError, type AxiosInstance } from "axios";

/**
 * BFF(Gateway) + Keycloak 세션 기반 Axios 클라이언트.
 *
 * 인증 모델:
 * - 클라이언트는 액세스 토큰을 보관하지 않는다. 브라우저의 세션 쿠키(HttpOnly)만 가진다.
 * - 모든 요청은 Gateway(BFF)로 가고, Gateway가 쿠키 세션을 검증한 뒤
 *   다운스트림 서비스로 Keycloak 토큰을 붙여 포워딩한다.
 * - 따라서 프론트는 Authorization 헤더를 직접 만들지 않는다. `withCredentials`로
 *   쿠키만 동봉하면 된다.
 *
 * 라우팅:
 * - 단일 베이스 `/api` 아래로 Gateway가 path 기준 라우팅한다.
 *   (예: /api/vendors, /api/purchase-orders, /api/items, /api/chat)
 * - dev: vite 프록시가 /api → Gateway(8080)로 전달 (vite.config.ts).
 * - prod: 같은 오리진의 /api를 Gateway가 받는다.
 */

// 누락 시 상대경로로 새어 잘못된 백엔드를 때리는 걸 막기 위해 즉시 실패시킨다.
function requireEnv(name: string): string {
  const value = (import.meta.env as Record<string, string | undefined>)[name];
  if (!value) throw new Error(`필수 환경변수 누락: ${name}`);
  return value;
}

// Spring Security 표준 진입점. 브라우저를 여기로 보내면 Gateway가 Keycloak으로 리다이렉트한다.
export const LOGIN_URL = "/oauth2/authorization/keycloak";

// 세션 만료(401) → 로그인 리다이렉트. 단, 이미 인증 흐름 중이면 루프 방지.
function redirectToLogin() {
  const { pathname } = window.location;
  if (pathname.startsWith("/oauth2") || pathname.startsWith("/login")) return;
  window.location.href = LOGIN_URL;
}

function createApiClient(): AxiosInstance {
  const instance = axios.create({
    baseURL: requireEnv("VITE_API_BASE_URL"), // 예: "/api"
    timeout: 10000,
    headers: { "Content-Type": "application/json" },
    withCredentials: true, // 세션 쿠키 동봉 (BFF 인증의 핵심)
  });

  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (error.response?.status === 401) {
        // 세션 만료 또는 BFF의 리프레시 실패 → 재로그인 필요.
        redirectToLogin();
      }
      return Promise.reject(error);
    },
  );

  return instance;
}

export const api = createApiClient();
