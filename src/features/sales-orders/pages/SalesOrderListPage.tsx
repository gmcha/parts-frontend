import { useState } from "react";

import { type AdminScope, AdminWarehouseTabs } from "@/components/common/AdminWarehouseTabs";
import { useRole } from "@/features/auth/hooks/useRole";

import { useSalesUser } from "../hooks/useSalesUser";
import { BranchShipmentPage } from "./BranchShipmentPage";
import { HqOrderListView } from "./HqOrderListView";

// 판매 관리(/sales-orders)를 역할에 따라 분기:
//  - 관리자(ADMIN) → 본사/지점 탭. 본사=지점 주문(SO) 관리, 지점=선택 지점 출고 처리.
//  - 본사(HQ_*)   → 지점에서 들어온 주문(SO) 관리
//  - 지점(BRANCH_*) → 출고 처리 (지점 출고 화면)
export function SalesOrderListPage() {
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
          <p className="text-sm text-muted-foreground">업무 › 판매 관리</p>
          <h1 className="mt-1 text-2xl font-bold">판매 관리</h1>
        </div>
        <AdminWarehouseTabs onChange={setScope} />
        {scope.tab === "HQ" ? (
          <HqOrderListView embedded />
        ) : scope.warehouse ? (
          <BranchShipmentPage warehouseOverride={scope.warehouse} embedded />
        ) : (
          <p className="text-sm text-muted-foreground">조회할 지점을 선택하세요.</p>
        )}
      </div>
    );
  }

  if (isHq) return <HqOrderListView />;
  if (isBranch) return <BranchShipmentPage />;

  return (
    <div className="p-10 text-center text-sm text-muted-foreground">
      판매 관리 화면 접근 권한이 없습니다.
    </div>
  );
}
