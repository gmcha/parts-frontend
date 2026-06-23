import { useSalesUser } from "@/features/sales-orders/hooks/useSalesUser";
import { BranchOrderListView } from "@/features/sales-orders/pages/BranchOrderListView";

import { OrderListPage } from "./OrderListPage";

/**
 * 구매 요청 현황 (/purchase-orders) — 역할별 분기.
 *  - 본사(HQ): 공급사로 나가는 구매 발주(PO) 현황
 *  - 지점(BRANCH): 본사로 올린 구매 요청(SO) 현황
 */
export function PurchaseRequestStatusPage() {
  const { isHq, isBranch, isLoading } = useSalesUser();

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }
  if (isHq) return <OrderListPage />;
  if (isBranch) return <BranchOrderListView />;

  return (
    <div className="p-10 text-center text-sm text-muted-foreground">
      구매 요청 화면 접근 권한이 없습니다.
    </div>
  );
}
