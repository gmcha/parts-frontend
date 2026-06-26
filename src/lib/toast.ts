import { Toast } from "@base-ui/react/toast";

import { getApiErrorMessage } from "@/lib/apiError";

/**
 * 전역 토스트 매니저(싱글톤).
 *
 * `createToastManager`는 React 밖(axios 인터셉터·TanStack Query 캐시 콜백 등)에서도
 * 호출 가능한 매니저를 만든다. UI는 AppProviders의 `<Toast.Provider toastManager={...}>`가
 * 이 싱글톤을 구독해 렌더링한다.
 */
export const toastManager = Toast.createToastManager();

/** 에러 객체 → 사람이 읽는 메시지로 변환해 에러 토스트 표시. */
export function toastError(error: unknown, fallback?: string): void {
  toastManager.add({
    title: "오류",
    description: getApiErrorMessage(error, fallback),
    type: "error",
    priority: "high",
  });
}

/** 성공 토스트. */
export function toastSuccess(description: string, title = "완료"): void {
  toastManager.add({ title, description, type: "success" });
}
