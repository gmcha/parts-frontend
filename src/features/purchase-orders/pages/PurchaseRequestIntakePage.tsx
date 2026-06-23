import { useSalesUser } from "@/features/sales-orders/hooks/useSalesUser";
import { SalesOrderCreatePage } from "@/features/sales-orders/pages/SalesOrderCreatePage";

import { OrderCreatePage } from "./OrderCreatePage";

/**
 * 구매 요청 접수 (/purchase-orders/new) — 역할별 분기.
 *  - 본사(HQ): 구매 발주(PO) 등록
 *  - 지점(BRANCH): 본사로 올리는 구매 요청(SO) 등록
 */
export function PurchaseRequestIntakePage() {
  const { isHq, isBranch, isLoading } = useSalesUser();

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }
  if (isHq) return <OrderCreatePage />;
  if (isBranch) return <SalesOrderCreatePage />;

  return (
    <div className="p-10 text-center text-sm text-muted-foreground">
      구매 요청 접수 화면 접근 권한이 없습니다.
    </div>
  );
}
