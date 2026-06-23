import { useSession } from "@/features/auth/api/session";

// 지점 주문 화면의 권한 판별. 역할 명명이 BRANCH_*/HQ_* 또는 (tenancyType + MANAGER/STAFF)
// 둘 다 가능해 모두 수용한다.
export function useSalesUser() {
  const { data: user, isLoading } = useSession();

  const role = user?.role ?? "";
  const isBranch =
    role === "BRANCH_MANAGER" || role === "BRANCH_STAFF" || user?.tenancyType === "BRANCH";
  const isBranchManager =
    role === "BRANCH_MANAGER" || (user?.tenancyType === "BRANCH" && role === "MANAGER");
  const isHq =
    role === "ADMIN" || role === "HQ_MANAGER" || role === "HQ_STAFF" || user?.tenancyType === "HQ";
  // 승인·거절 권한 = 본사 매니저 + ADMIN
  const isHqApprover =
    role === "ADMIN" || role === "HQ_MANAGER" || (user?.tenancyType === "HQ" && role === "MANAGER");

  return { user, isLoading, isBranch, isBranchManager, isHq, isHqApprover };
}
