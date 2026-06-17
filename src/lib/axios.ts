import axios, { type AxiosInstance } from "axios";

// 인증 토큰 주입 + 공통 에러 처리 인터셉터를 인스턴스에 적용
function attachInterceptors(instance: AxiosInstance) {
  // 요청 인터셉터 — 모든 요청에 인증 토큰 자동 주입
  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem("accessToken");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  // 응답 인터셉터 — 공통 에러 처리
  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        // TODO: 인증 만료 → 로그아웃/리프레시 처리 (auth store 만든 뒤 연결)
      }
      return Promise.reject(error);
    },
  );

  return instance;
}

// [procurement] 필수 환경변수 검증 추가분 (병합 시 충돌 주의)
// 누락 시 상대경로로 요청이 새어 잘못된 백엔드를 때리는 걸 막기 위해 즉시 실패시킨다.
function requireEnv(name: string): string {
  const value = (import.meta.env as Record<string, string | undefined>)[name];
  if (!value) throw new Error(`필수 환경변수 누락: ${name}`);
  return value;
}

// 발주(procurement) 서비스 — hpe-server:8084
export const api = attachInterceptors(
  axios.create({
    baseURL: requireEnv("VITE_API_BASE_URL"),
    timeout: 10000,
    headers: { "Content-Type": "application/json" },
  }),
);

// [procurement] item 서비스 연동 추가분 (병합 시 충돌 주의)
// 품목(item) 서비스 — hpe-server:8082 (크로스 도메인이라 별도 인스턴스)
export const itemApi = attachInterceptors(
  axios.create({
    baseURL: requireEnv("VITE_ITEM_API_BASE_URL"),
    timeout: 10000,
    headers: { "Content-Type": "application/json" },
  }),
);
