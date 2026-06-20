import { useSession } from "../api/session";

/**
 * 세션 role/tenancyType 기반 권한 판별. 역할 명명이 ADMIN, HQ_x, BRANCH_x 또는
 * (tenancyType + MANAGER/STAFF) 둘 다 가능해 모두 수용한다.
 */
export function useRole() {
  const { data: user, isLoading } = useSession();
  const role = user?.role ?? "";

  const isAdmin = role === "ADMIN";
  // 상호배타: 지점을 먼저 판정하고 HQ는 그 외(세션 있을 때)로 둬 플래그 충돌(오분기) 방지.
  const isBranch =
    role === "BRANCH_MANAGER" || role === "BRANCH_STAFF" || user?.tenancyType === "BRANCH";
  const isHq = !isBranch && !!user;

  return { user, isLoading, isAdmin, isHq, isBranch };
}
