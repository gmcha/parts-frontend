import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { toastError } from "./toast";

// 401은 axios 인터셉터가 로그인 리다이렉트 처리 → 토스트 생략(중복·노이즈 방지).
function shouldToast(error: unknown): boolean {
  return !(isAxiosError(error) && error.response?.status === 401);
}

export const queryClient = new QueryClient({
  // 쿼리(읽기) 에러는 다른 UI 표면이 없어 조용히 실패하기 쉬움 → 기본으로 토스트.
  // 끄려면 useQuery({ meta: { errorToast: false } }).
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.meta?.errorToast === false) return;
      if (shouldToast(error)) toastError(error);
    },
  }),
  // 뮤테이션(쓰기)은 다이얼로그가 인라인으로 에러를 보여주는 곳이 많음 → 중복 방지 위해 opt-in.
  // 켜려면 useMutation({ meta: { errorToast: true } }).
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      if (mutation.meta?.errorToast !== true) return;
      if (shouldToast(error)) toastError(error);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1분간은 데이터를 "신선"하다고 보고 재요청 안 함
      retry: 1, // 실패 시 1번만 재시도
      refetchOnWindowFocus: false, // 창 포커스마다 재요청 끄기 (ERP에선 보통 끔)
    },
  },
});
