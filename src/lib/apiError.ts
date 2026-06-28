import { isAxiosError } from "axios";

// 백엔드 에러(RFC 7807 ProblemDetail)에서 사람이 읽을 메시지를 추출.
// 형식: { detail, title, status, code, ... } — detail을 우선 사용.
export function getApiErrorMessage(
  error: unknown,
  fallback = "요청을 처리하지 못했습니다.",
): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as { detail?: string; title?: string } | undefined;
    return data?.detail || data?.title || error.message || fallback;
  }
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

// 404(삭제됨/없음) 판별 — 작업 이력에서 이미 삭제된 주문으로 진입한 경우 등 graceful 처리용.
export function isNotFoundError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}
