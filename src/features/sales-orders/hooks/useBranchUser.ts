import { useSession } from "@/features/auth/api/session";

// 지점 발주 페이지의 권한 판별. 세션 역할 명명이 BRANCH_* 또는 (tenancyType BRANCH + MANAGER/STAFF)
// 둘 다 가능해 모두 수용한다.
export function useBranchUser() {
  const { data: user, isLoading } = useSession();

  const role = user?.role ?? "";
  const isBranch =
    role === "BRANCH_MANAGER" || role === "BRANCH_STAFF" || user?.tenancyType === "BRANCH";
  const isBranchManager =
    role === "BRANCH_MANAGER" || (user?.tenancyType === "BRANCH" && role === "MANAGER");

  return { user, isLoading, isBranch, isBranchManager };
}
