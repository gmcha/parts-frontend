import { useSalesUser } from "../hooks/useSalesUser";
import { BranchShipmentPage } from "./BranchShipmentPage";
import { HqOrderListView } from "./HqOrderListView";

// 판매 관리(/sales-orders)를 역할에 따라 분기:
//  - 본사(ADMIN/HQ_*) → 지점에서 들어온 주문(SO) 관리
//  - 지점(BRANCH_*)   → 출고 처리 (구 지점 출고 화면)
export function SalesOrderListPage() {
  const { isHq, isBranch, isLoading } = useSalesUser();

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }
  if (isHq) return <HqOrderListView />;
  if (isBranch) return <BranchShipmentPage />;

  return (
    <div className="p-10 text-center text-sm text-muted-foreground">
      판매 관리 화면 접근 권한이 없습니다.
    </div>
  );
}
