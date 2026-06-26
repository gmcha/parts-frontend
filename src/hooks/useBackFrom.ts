import { useLocation } from "react-router";

/**
 * 다른 메뉴(나의 할 일·작업 이력 등)에서 상세로 진입했을 때 라우터 state(soNavFrom)의 진입 경로를 읽어
 * 뒤로 가기를 그곳으로 되돌린다. 없으면 해당 도메인 기본 목록(fallback)으로. useSoNav와 같은 soNavFrom 키를 공유한다.
 * (브레드크럼은 진입 경로와 무관하게 페이지의 실제 위치를 그대로 표시 — 뒤로 가기만 진입점으로 돌린다.)
 */
export function useBackFrom(fallback: string): string {
  const from = (useLocation().state as { soNavFrom?: { path?: string } } | null)?.soNavFrom?.path;
  return from ?? fallback;
}
