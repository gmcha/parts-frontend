import { useSession } from "../api/session";

/**
 * 세션 role/tenancyType 기반 권한 판별. 역할 명명이 ADMIN, HQ_x, BRANCH_x 또는
 * (tenancyType + MANAGER/STAFF) 둘 다 가능해 모두 수용한다.
 */
export function useRole() {
  const { data: user, isLoading } = useSession();
  const role = user?.role ?? "";

  const isAdmin = role === "ADMIN";
  const isHq =
    role === "ADMIN" || role === "HQ_MANAGER" || role === "HQ_STAFF" || user?.tenancyType === "HQ";
  const isBranch =
    role === "BRANCH_MANAGER" || role === "BRANCH_STAFF" || user?.tenancyType === "BRANCH";

  return { user, isLoading, isAdmin, isHq, isBranch };
}
