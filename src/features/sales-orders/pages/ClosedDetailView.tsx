import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router";

import { Field, FieldLabel } from "@/components/ui/field";

import type { SalesOrderDetail } from "../api/salesOrders";
import { SalesOrderHistory } from "../components/SalesOrderHistory";
import { SalesOrderLinesReadonly } from "../components/SalesOrderLinesReadonly";
import { SalesOrderStatusBadge } from "../components/SalesOrderStatusBadge";
import { useSoNav } from "../hooks/useSoNav";

// 종료된 주문 상세 (CANCELED/REJECTED, BRANCH_*) — DRAFT 상세와 동일한 레이아웃의 읽기 전용.
// 취소/반려 사유·담당자·일시는 우측 변경 이력 타임라인에서 확인한다.
export function ClosedDetailView({ order }: { order: SalesOrderDetail }) {
  const navigate = useNavigate();
  const { listPath, group, listLabel } = useSoNav();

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
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* 요청 정보 */}
          <div className="rounded-lg border border-border/40 p-5">
            <div className="mb-4 flex items-center gap-2">
              <p className="text-sm font-medium text-muted-foreground">요청 정보</p>
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                {order.soNumber}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5">
              <Field>
                <FieldLabel>요청 지점</FieldLabel>
                <p className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">◇</span>
                  <span className="font-medium">{order.warehouse.name}</span>
                  <span className="text-muted-foreground">{order.warehouse.code}</span>
                </p>
              </Field>
              <Field>
                <FieldLabel>메모</FieldLabel>
                <p className="text-sm whitespace-pre-wrap">{order.note?.trim() || "—"}</p>
              </Field>
            </div>
          </div>

          {/* 요청 품목 (읽기 전용, 재고 컬럼 숨김) */}
          <SalesOrderLinesReadonly lines={order.lines} showStock={false} />

          {/* 합계 */}
          <div className="flex items-center justify-between rounded-lg border border-border/40 px-5 py-4">
            <p className="text-sm text-muted-foreground">
              총 라인 {order.totalLineCount}건 · 총 수량{" "}
              {order.totalItemQuantity.toLocaleString("ko-KR")}
            </p>
          </div>
        </div>

        <SalesOrderHistory history={order.history} />
      </div>
    </div>
  );
}
