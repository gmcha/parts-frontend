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
  email: string;
  position: string | null;
  role: UserRole;
  tenancyType: TenancyType;
  tenancyCode: string;
  status: UserStatus;
  createdAt: string;
  passwordChangedAt: string | null; // 비밀번호 마지막 변경 시각 (미변경 시 null)
  lastLoginAt: string | null; // 마지막 로그인 시각 (getMe 근사, 미기록 시 null)
}

export const SESSION_QUERY_KEY = ["session"] as const;

/**
 * 세션 조회. 200(JSON) → 로그인, 401 → 비로그인.
 *
 * 게이트웨이가 /api/** 비로그인 요청에 401을 반환한다(apiAwareAuthEntryPoint).
 * → 쿼리가 거절되고, axios 인터셉터(axios.ts)가 401을 받아 Keycloak으로 리다이렉트한다.
 * RequireAuth 가드도 isError를 보고 같은 곳으로 보낸다.
 */
export function useSession() {
  return useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: async (): Promise<SessionUser> => {
      const res = await api.get<SessionUser>("/users/me");
      return res.data;
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
