import { useState } from "react";

import { type AdminScope, AdminWarehouseTabs } from "@/components/common/AdminWarehouseTabs";
import { useRole } from "@/features/auth/hooks/useRole";
import { useSalesUser } from "@/features/sales-orders/hooks/useSalesUser";
import { AdminBranchRequestView } from "@/features/sales-orders/pages/AdminBranchRequestView";
import { BranchOrderListView } from "@/features/sales-orders/pages/BranchOrderListView";

import { OrderListPage } from "./OrderListPage";

/**
 * 구매 요청 현황 (/purchase-orders) — 역할별 분기.
 *  - 관리자(ADMIN): 본사/지점 탭. 본사=공급사 발주(PO), 지점=선택 지점의 구매 요청(SO).
 *  - 본사(HQ): 공급사로 나가는 구매 발주(PO) 현황
 *  - 지점(BRANCH): 본사로 올린 구매 요청(SO) 현황
 */
export function PurchaseRequestStatusPage() {
  const { isHq, isBranch, isLoading } = useSalesUser();
  const { isAdmin } = useRole();
  const [scope, setScope] = useState<AdminScope>({ tab: "HQ", warehouse: undefined });

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }

  if (isAdmin) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-sm text-muted-foreground">업무 › 구매 관리 › 구매 요청 현황</p>
          <h1 className="mt-1 text-2xl font-bold">구매 요청 현황</h1>
        </div>
        <AdminWarehouseTabs onChange={setScope} hideHqDropdown />
        {scope.tab === "HQ" ? (
          <OrderListPage embedded />
        ) : (
          <AdminBranchRequestView
            branchCode={scope.warehouse?.code ?? ""}
            branchName={scope.warehouse?.name}
          />
        )}
      </div>
    );
  }

  if (isHq) return <OrderListPage />;
  if (isBranch) return <BranchOrderListView />;

  return (
    <div className="p-10 text-center text-sm text-muted-foreground">
      구매 요청 화면 접근 권한이 없습니다.
    </div>
  );
}
