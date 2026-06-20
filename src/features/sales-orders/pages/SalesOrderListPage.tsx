import { useSalesUser } from "../hooks/useSalesUser";
import { BranchOrderListView } from "./BranchOrderListView";
import { HqOrderListView } from "./HqOrderListView";

// 같은 라우트(/sales-orders)를 역할에 따라 분기:
//  - 지점(BRANCH_*) → 내 지점 발주 요청
//  - 본사(ADMIN/HQ_*) → 발주 요청 본사
export function SalesOrderListPage() {
  const { isHq, isBranch, isLoading } = useSalesUser();

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }
  if (isHq) return <HqOrderListView />;
  if (isBranch) return <BranchOrderListView />;

  return (
    <div className="p-10 text-center text-sm text-muted-foreground">
      발주 요청 화면 접근 권한이 없습니다.
    </div>
  );
}
