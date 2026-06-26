import { Check, ChevronLeft } from "lucide-react";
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

import { useDeliverSalesOrder } from "../api/salesOrderMutations";
import type { SalesOrderDetail } from "../api/salesOrders";
import { SalesOrderStatusBadge } from "../components/SalesOrderStatusBadge";
import { useSalesUser } from "../hooks/useSalesUser";
import { useSoNav } from "../hooks/useSoNav";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// "2026-05-22 14:18" → "2026·05·22 (목) · 14:18"
function formatShipDateTime(v: string | null): string {
  if (!v) return "—";
  const [date, time] = v.split(" ");
  const [y, m, d] = date.split("-");
  const dt = new Date(`${date}T${time ?? "00:00"}`);
  const weekday = Number.isNaN(dt.getTime()) ? "" : ` (${WEEKDAYS[dt.getDay()]})`;
  return `${y}·${m}·${d}${weekday}${time ? ` · ${time}` : ""}`;
}

// 입고 처리 (SHIPPED, BRANCH_*) — 본사가 출고한 주문를 지점이 입고 확인한다.
// 입고 등록 시 SHIPPED → DELIVERED (전량 입고, 지점창고 재고 자동 반영).
export function InboundConfirmView({ order }: { order: SalesOrderDetail }) {
  const navigate = useNavigate();
  const { listPath, crumbPath, group, listLabel } = useSoNav();
  const { user } = useSalesUser();
  const deliver = useDeliverSalesOrder();
  const [confirmOpen, setConfirmOpen] = useState(false);

  // 입고는 수신 지점(요청 지점) 소속만 등록할 수 있다.
  const isOwner = user?.tenancyCode === order.warehouse.code;

  const handleConfirmOpenChange = (next: boolean) => {
    if (!next) deliver.reset(); // 닫을 때 이전 에러 초기화
    setConfirmOpen(next);
  };

  const handleDeliver = async () => {
    try {
      await deliver.mutateAsync(order.soNumber);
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
            {group} ›{" "}
            <button
              type="button"
              onClick={() => navigate(crumbPath)}
              className="hover:text-foreground hover:underline"
            >
              {listLabel}
            </button>{" "}
            › {order.soNumber} › 도착 입고 확인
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
            <span className="text-sm font-medium text-muted-foreground">도착 입고 확인</span>
            <SalesOrderStatusBadge status={order.status} />
          </div>
        </div>

        {isOwner && (
          <Button className="gap-1.5" onClick={() => setConfirmOpen(true)}>
            <Check className="size-4" />
            입고 등록
          </Button>
        )}
      </div>

      {/* 주문 요약 */}
      <div className="rounded-lg border border-border p-5">
        <p className="mb-4 text-sm font-medium text-muted-foreground">주문 요약</p>
        <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">▤ 본사 출고 일자</span>
            <span className="text-sm font-medium">{formatShipDateTime(order.shippedAt)}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">◇ 본사 창고</span>
            {order.hqWarehouse ? (
              <>
                <span className="text-sm font-medium">{order.hqWarehouse.name}</span>
                <span className="text-xs text-muted-foreground">{order.hqWarehouse.code}</span>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">—</span>
            )}
          </div>
        </div>
      </div>

      {/* 도착 품목 확인 */}
      <div className="rounded-lg border border-border">
        <div className="flex items-center gap-2 px-5 py-4">
          <p className="text-sm font-medium">도착 품목 확인</p>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {order.lines.length} 라인
          </span>
        </div>

        <div className="overflow-x-auto">
          <div className="grid grid-cols-[minmax(10rem,1fr)_90px_110px_130px] items-center gap-3 border-y bg-muted/30 px-5 py-2 text-xs text-muted-foreground">
            <span className="px-1">부품</span>
            <span className="text-center">단위</span>
            <span className="text-right">출고 수량</span>
            <span className="text-right">도착 수량</span>
          </div>

          {order.lines.map((line, index) => (
            <div
              key={index}
              className="grid grid-cols-[minmax(10rem,1fr)_90px_110px_130px] items-center gap-3 border-b px-5 py-3"
            >
              <div className="min-w-0 px-1">
                <p className="truncate text-sm font-medium">{line.name || line.sku}</p>
                <p className="text-xs text-muted-foreground">{line.sku}</p>
              </div>
              <span className="text-center text-sm text-muted-foreground">{line.unit || "—"}</span>
              <span className="text-right text-sm font-medium">
                {line.qty.toLocaleString("ko-KR")}
              </span>
              <div className="flex justify-end">
                {/* 입력칸처럼 보이지만 편집·클릭 불가 (전량 입고이므로 출고 수량 그대로) */}
                <input
                  type="text"
                  value={line.qty.toLocaleString("ko-KR")}
                  readOnly
                  tabIndex={-1}
                  aria-label="도착 수량"
                  className="pointer-events-none w-20 rounded-md border bg-background px-2 py-1 text-right text-sm font-medium"
                />
              </div>
            </div>
          ))}
        </div>

        {/* 합계 */}
        <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            총 품목 수 <span className="font-medium text-foreground">{order.totalLineCount}종</span>{" "}
            · 출고 합계{" "}
            <span className="font-medium text-foreground">
              {order.totalItemQuantity.toLocaleString("ko-KR")}
            </span>{" "}
            · 도착 합계{" "}
            <span className="font-medium text-foreground">
              {order.totalItemQuantity.toLocaleString("ko-KR")}
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            확정 시 {order.warehouse.name} 창고재고 +
            {order.totalItemQuantity.toLocaleString("ko-KR")} 자동 반영
          </p>
        </div>
      </div>

      {/* 입고 등록 확인 */}
      <Dialog open={confirmOpen} onOpenChange={handleConfirmOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>입고 등록</DialogTitle>
            <DialogDescription>
              {order.soNumber}을(를) 입고 처리하시겠어요?
              <br />
              확정 후에는 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          {deliver.error && (
            <p className="text-sm text-destructive">{getApiErrorMessage(deliver.error)}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
              닫기
            </Button>
            <Button
              type="button"
              onClick={handleDeliver}
              disabled={deliver.isPending}
              className="gap-1.5"
            >
              <Check className="size-4" />
              {deliver.isPending ? "입고 처리 중…" : "입고 등록"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
