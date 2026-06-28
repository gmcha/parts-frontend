import { useParams } from "react-router";

import { isNotFoundError } from "@/lib/apiError";

import { useSalesOrder } from "../api/salesOrders";
import { useSalesUser } from "../hooks/useSalesUser";
import { ApprovalView } from "./ApprovalView";
import { ClosedDetailView } from "./ClosedDetailView";
import { DraftDetailView } from "./DraftDetailView";
import { InboundConfirmView } from "./InboundConfirmView";
import { RequestedDetailView } from "./RequestedDetailView";

// 주문 상세 라우트(/sales-orders/:soNumber). 상태 + 역할로 화면을 분기한다.
//  - DRAFT(지점)                → 임시저장 상세 (수정/제출/삭제)
//  - REQUESTED + ADMIN/HQ_MANAGER → 승인 화면 (수신창고/가용성/승인·거절)
//  - REQUESTED + 그 외(HQ_STAFF, BRANCH_*) → REQUESTED 상세 (BRANCH_MANAGER는 취소)
//  - SHIPPED(지점)               → 입고 처리 (입고 등록 → DELIVERED)
//  - CANCELED/REJECTED(지점)     → 종료 상세 (DRAFT 레이아웃의 읽기 전용)
//  - 그 외 상태                  → 읽기 전용 상세
export function SalesOrderDetailPage() {
  const { soNumber = "" } = useParams();
  const { isBranch, isHq, isHqApprover, isLoading: sessionLoading } = useSalesUser();
  // 권한/세션 확정 후에만 상세 조회 (비권한 사용자의 불필요한 요청 차단)
  const {
    data: order,
    isLoading,
    error,
  } = useSalesOrder(soNumber, !sessionLoading && (isBranch || isHq));

  if (sessionLoading || isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }

  if (!isBranch && !isHq) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        주문 접근 권한이 없습니다.
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        {isNotFoundError(error) ? "이미 삭제된 주문입니다." : "주문을 불러오지 못했습니다."}
      </div>
    );
  }

  // DRAFT 편집 동선(수정/삭제/제출)은 지점 사용자에게만. 그 외(HQ 등)는 읽기 전용.
  if (order.status === "DRAFT" && isBranch) return <DraftDetailView order={order} />;
  if (order.status === "REQUESTED" && isHqApprover) return <ApprovalView order={order} />;
  if (order.status === "SHIPPED" && isBranch) return <InboundConfirmView order={order} />;
  if ((order.status === "CANCELED" || order.status === "REJECTED") && isBranch)
    return <ClosedDetailView order={order} />;
  return <RequestedDetailView order={order} />;
}
