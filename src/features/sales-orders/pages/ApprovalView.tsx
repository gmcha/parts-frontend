import { Check, ChevronLeft, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/apiError";

import { useApproveSalesOrder } from "../api/salesOrderMutations";
import { type SalesOrderDetail, useAvailability, useWarehouseOptions } from "../api/salesOrders";
import { ApprovalLines } from "../components/ApprovalLines";
import { RejectReasonDialog } from "../components/RejectReasonDialog";
import { RequestInfoCard } from "../components/RequestInfoCard";
import { SalesOrderHistory } from "../components/SalesOrderHistory";
import { SalesOrderStatusBadge } from "../components/SalesOrderStatusBadge";
import { useSoNav } from "../hooks/useSoNav";

// 승인 화면 (ADMIN / HQ_MANAGER, REQUESTED) — 수신 창고 선택 + 가용성 점검 + 승인/거절.
export function ApprovalView({ order }: { order: SalesOrderDetail }) {
  const navigate = useNavigate();
  const { listPath, group, listLabel } = useSoNav();
  const [recvWarehouse, setRecvWarehouse] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);

  const { data: warehouses = [] } = useWarehouseOptions();
  const { data: availability } = useAvailability(order.soNumber, recvWarehouse);
  const approve = useApproveSalesOrder();

  const bySku = availability?.bySku ?? {};
  const summary = availability?.summary;

  const handleApprove = async () => {
    if (!recvWarehouse) return;
    try {
      await approve.mutateAsync({ soNumber: order.soNumber, toWarehouseCode: recvWarehouse });
      navigate(listPath);
    } catch {
      // 실패 메시지는 에러 배너에서 표시
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {group} ›{" "}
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
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="gap-1.5"
            disabled={approve.isPending}
            onClick={() => setRejectOpen(true)}
          >
            <X className="size-4" />
            거절
          </Button>
          <Button
            type="button"
            className="gap-1.5"
            disabled={!recvWarehouse || approve.isPending}
            onClick={handleApprove}
          >
            <Check className="size-4" />
            {approve.isPending ? "승인 중…" : "승인"}
          </Button>
        </div>
      </div>

      {approve.error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(approve.error)}
        </div>
      )}

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <RequestInfoCard
            order={order}
            dateLabel="요청일"
            dateValue={order.requestedAt}
            actorLabel="승인자"
            actorValue="미정"
            hqWarehouse={
              <Select value={recvWarehouse} onValueChange={(v) => setRecvWarehouse(v ?? "")}>
                <SelectTrigger className="w-full max-w-xs">
                  <SelectValue placeholder="본사 창고 선택" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((w) => (
                    <SelectItem key={w.code} value={w.code}>
                      {w.name} ({w.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />

          <ApprovalLines
            lines={order.lines}
            availabilityBySku={bySku}
            shortageLineCount={summary?.shortageLineCount}
          />

          {order.note?.trim() && (
            <div className="rounded-lg border border-border/40 p-5">
              <p className="mb-1 text-sm font-medium text-muted-foreground">요청 메모</p>
              <p className="text-sm whitespace-pre-wrap">{order.note}</p>
            </div>
          )}

          {/* 합계 */}
          <div className="flex items-center justify-between rounded-lg border border-border/40 px-5 py-4 text-sm">
            <p className="text-muted-foreground">
              총 품목 수{" "}
              <span className="font-medium text-foreground">{order.totalLineCount}종</span> · 요청
              합계{" "}
              <span className="font-medium text-foreground">
                {order.totalItemQuantity.toLocaleString("ko-KR")}
              </span>
              {summary && summary.totalShortageQuantity > 0 && (
                <>
                  {" "}
                  · 부족{" "}
                  <span className="font-medium text-red-600">
                    −{summary.totalShortageQuantity.toLocaleString("ko-KR")}
                  </span>
                </>
              )}
            </p>
            <span className="text-xs text-muted-foreground">승인 권한 · ADMIN · HQ_MANAGER</span>
          </div>
        </div>

        <SalesOrderHistory history={order.history} />
      </div>

      <RejectReasonDialog
        soNumber={order.soNumber}
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        onRejected={() => navigate(listPath)}
      />
    </div>
  );
}
