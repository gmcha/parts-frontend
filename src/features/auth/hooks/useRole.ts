import type { SessionUser } from "../api/session";
import { useSession } from "../api/session";

/** useRole이 돌려주는 정규화된 권한 플래그. permissions.ts의 can()이 이걸 입력으로 받는다. */
export interface RoleFlags {
  user: SessionUser | undefined;
  isLoading: boolean;
  isAdmin: boolean;
  isHq: boolean;
  isBranch: boolean;
  isManager: boolean;
}

/**
 * 세션 role/tenancyType 기반 권한 판별. 역할 명명이 ADMIN, HQ_x, BRANCH_x 또는
 * (tenancyType + MANAGER/STAFF) 둘 다 가능해 모두 수용한다.
 */
export function useRole(): RoleFlags {
  const { data: user, isLoading } = useSession();
  const role = user?.role ?? "";

  const isAdmin = role === "ADMIN";
  // 상호배타: 지점을 먼저 판정하고 HQ는 그 외(세션 있을 때)로 둬 플래그 충돌(오분기) 방지.
  const isBranch =
    role === "BRANCH_MANAGER" || role === "BRANCH_STAFF" || user?.tenancyType === "BRANCH";
  const isHq = !isBranch && !!user;
  // 지점/본사 매니저(또는 tenancyType+MANAGER). 소속 작업 이력 등 매니저 전용 화면 노출·가드용.
  const isManager = role === "HQ_MANAGER" || role === "BRANCH_MANAGER" || role === "MANAGER";

  return { user, isLoading, isAdmin, isHq, isBranch, isManager };
}
