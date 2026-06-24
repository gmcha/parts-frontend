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
import { useSoNav } from "../hooks/useSoNav";

interface InfoConfig {
  dateLabel: string;
  dateValue: string | null;
  actorLabel: string;
  actorValue: string;
  // "hidden"(미표시) | "tbd"(미정) | "named"(본사 창고 이름·코드)
  hqWarehouse: "hidden" | "tbd" | "named";
}

// 상태별 요청 정보 카드 구성 (REQUESTED 상세 기준 + SHIPPED/REJECTED/DELIVERED 차이점).
function infoConfig(order: SalesOrderDetail): InfoConfig {
  switch (order.status) {
    case "SHIPPED":
      return {
        dateLabel: "배송 시작일",
        dateValue: order.shippedAt,
        actorLabel: "승인자",
        actorValue: order.approverName ?? "—",
        hqWarehouse: "named",
      };
    case "REJECTED":
      return {
        dateLabel: "반려일",
        dateValue: order.rejectedAt,
        actorLabel: "반려자",
        actorValue: order.rejectedName ?? "—",
        hqWarehouse: "hidden",
      };
    case "DELIVERED":
      return {
        dateLabel: "배송 완료일",
        dateValue: order.deliveredAt,
        actorLabel: "입고 등록자",
        actorValue: order.deliveredName ?? "—",
        hqWarehouse: "named",
      };
    default: // REQUESTED
      return {
        dateLabel: "요청일",
        dateValue: order.requestedAt,
        actorLabel: "승인자",
        actorValue: "미정",
        hqWarehouse: "tbd",
      };
  }
}

// 읽기 전용 상세 (REQUESTED/SHIPPED/REJECTED/DELIVERED).
// REQUESTED + BRANCH_MANAGER(본인 지점)에게만 우측 상단 취소 버튼을 노출한다.
export function RequestedDetailView({ order }: { order: SalesOrderDetail }) {
  const navigate = useNavigate();
  const { listPath } = useSoNav();
  const { user, isBranch, isBranchManager } = useSalesUser();
  const cancel = useCancelSalesOrder();
  const [cancelOpen, setCancelOpen] = useState(false);

  const cfg = infoConfig(order);
  const isOwner = user?.tenancyCode === order.warehouse.code;
  const canCancel = order.status === "REQUESTED" && isBranchManager && isOwner;
  const listLabel = isBranch ? "내 지점 주문" : "주문";

  const handleCancelOpenChange = (next: boolean) => {
    if (!next) cancel.reset(); // 닫을 때 이전 에러 초기화
    setCancelOpen(next);
  };

  const handleCancel = async () => {
    try {
      await cancel.mutateAsync(order.soNumber);
      navigate(listPath);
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
            지점 주문 ›{" "}
            <button
              type="button"
              onClick={() => navigate(listPath)}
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
              onClick={() => navigate(listPath)}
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
            dateLabel={cfg.dateLabel}
            dateValue={cfg.dateValue}
            actorLabel={cfg.actorLabel}
            actorValue={cfg.actorValue}
            hqWarehouse={
              cfg.hqWarehouse === "hidden" ? undefined : cfg.hqWarehouse === "named" &&
                order.hqWarehouse ? (
                <>
                  <span className="text-sm font-medium">{order.hqWarehouse.name}</span>
                  <span className="text-xs text-muted-foreground">{order.hqWarehouse.code}</span>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">미정</span>
              )
            }
          />

          <SalesOrderLinesReadonly lines={order.lines} showStock={false} />

          {order.note?.trim() && (
            <div className="rounded-lg border border-border/40 p-5">
              <p className="mb-1 text-sm font-medium text-muted-foreground">요청 메모</p>
              <p className="text-sm whitespace-pre-wrap">{order.note}</p>
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg border border-border/40 px-5 py-4">
            <p className="text-sm text-muted-foreground">
              총 라인 {order.totalLineCount}건 · 총 수량{" "}
              {order.totalItemQuantity.toLocaleString("ko-KR")}
            </p>
          </div>
        </div>

        <SalesOrderHistory history={order.history} />
      </div>

      {/* 취소 확인 */}
      <Dialog open={cancelOpen} onOpenChange={handleCancelOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>주문 취소</DialogTitle>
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
