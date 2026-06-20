import { Ban, ChevronLeft } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/apiError";

import { useCancelSalesOrder } from "../api/salesOrderMutations";
import type { SalesOrderDetail } from "../api/salesOrders";
import { RequestInfoCard } from "../components/RequestInfoCard";
import { SalesOrderHistory } from "../components/SalesOrderHistory";
import { SalesOrderLinesReadonly } from "../components/SalesOrderLinesReadonly";
import { SalesOrderStatusBadge } from "../components/SalesOrderStatusBadge";
import { useSalesUser } from "../hooks/useSalesUser";

// REQUESTED 상세 (HQ_STAFF, BRANCH_*) — 읽기 전용. 수신 창고 "미정".
// BRANCH_MANAGER(본인 지점)에게만 우측 상단 취소 버튼을 노출한다.
export function RequestedDetailView({ order }: { order: SalesOrderDetail }) {
  const navigate = useNavigate();
  const { user, isBranch, isBranchManager } = useSalesUser();
  const cancel = useCancelSalesOrder();
  const [cancelOpen, setCancelOpen] = useState(false);

  const isOwner = user?.tenancyCode === order.warehouse.code;
  const canCancel = isBranchManager && isOwner;
  const listLabel = isBranch ? "내 지점 발주 요청" : "발주 요청";

  const handleCancel = async () => {
    try {
      await cancel.mutateAsync(order.soNumber);
      navigate("/sales-orders");
    } catch {
      // 실패 메시지는 다이얼로그에서 표시
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            발주 ›{" "}
            <button
              type="button"
              onClick={() => navigate("/sales-orders")}
              className="hover:text-foreground hover:underline"
            >
              {listLabel}
            </button>{" "}
            › {order.soNumber}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              aria-label="목록으로"
              onClick={() => navigate("/sales-orders")}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </button>
            <h1 className="text-2xl font-bold">{order.soNumber}</h1>
            <SalesOrderStatusBadge status={order.status} />
          </div>
        </div>
        {canCancel && (
          <Button
            type="button"
            variant="destructive"
            className="gap-1.5"
            onClick={() => setCancelOpen(true)}
          >
            <Ban className="size-4" />
            취소
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <RequestInfoCard
            order={order}
            recvWarehouse={<span className="text-sm text-muted-foreground">미정</span>}
          />

          <SalesOrderLinesReadonly lines={order.lines} showStock={false} />

          {order.note?.trim() && (
            <div className="rounded-xl border bg-card p-5">
              <p className="mb-1 text-sm font-medium text-muted-foreground">요청 메모</p>
              <p className="text-sm whitespace-pre-wrap">{order.note}</p>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border bg-card px-5 py-4">
            <p className="text-sm text-muted-foreground">
              총 라인 {order.totalLineCount}건 · 총 수량{" "}
              {order.totalItemQuantity.toLocaleString("ko-KR")}
            </p>
          </div>
        </div>

        <SalesOrderHistory history={order.history} />
      </div>

      {/* 취소 확인 */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>발주 요청 취소</DialogTitle>
            <DialogDescription>
              {order.soNumber} 요청을 취소하시겠어요? 취소 후에는 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          {cancel.error && (
            <p className="text-sm text-destructive">{getApiErrorMessage(cancel.error)}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCancelOpen(false)}>
              닫기
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleCancel}
              disabled={cancel.isPending}
              className="gap-1.5"
            >
              <Ban className="size-4" />
              {cancel.isPending ? "취소 중…" : "요청 취소"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
