import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

export type UserRole = "ADMIN" | "MANAGER" | "STAFF" | (string & {});
export type TenancyType = "HQ" | "BRANCH" | (string & {});
export type UserStatus = "PENDING" | "ACTIVE" | "INACTIVE" | (string & {});

/** 현재 로그인 유저. BFF가 세션 쿠키로 인증을 검증해 돌려준다. (GET /api/users/me) */
export interface SessionUser {
  id: string;
  employeeNumber: string;
  name: string;
  position: string;
  role: UserRole;
  tenancyType: TenancyType;
  tenancyCode: string;
  status: UserStatus;
  createdAt: string;
}

export const SESSION_QUERY_KEY = ["session"] as const;

/**
 * 세션 조회. 200(JSON) → 로그인, 그 외 → 비로그인.
 *
 * ⚠️ 게이트웨이가 비로그인 요청에 401이 아니라 302 → 로그인 페이지(HTML)로 응답한다.
 * axios(XHR)는 리다이렉트를 자동 추종하므로 401을 볼 수 없고, 200 + HTML을 받는다.
 * 따라서 content-type이 JSON인지로 로그인 여부를 판별한다.
 * (정석 해결은 백엔드가 /api/** 에 대해 401을 반환하는 것 — BACKEND 참고)
 */
export function useSession() {
  return useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: async (): Promise<SessionUser> => {
      const res = await api.get<SessionUser>("/users/me");
      const contentType = String(res.headers["content-type"] ?? "");
      if (!contentType.includes("application/json")) {
        // 로그인 페이지로 리다이렉트당함 = 비로그인
        throw new Error("UNAUTHENTICATED");
      }
      return res.data;
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
