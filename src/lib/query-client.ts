import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1분간은 데이터를 "신선"하다고 보고 재요청 안 함
      retry: 1, // 실패 시 1번만 재시도
      refetchOnWindowFocus: false, // 창 포커스마다 재요청 끄기 (ERP에선 보통 끔)
    },
  },
});
