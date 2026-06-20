import { ChevronLeft, Pencil, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { getApiErrorMessage } from "@/lib/apiError";

import { useDeleteSalesOrder, useSubmitSalesOrder } from "../api/salesOrderMutations";
import { useSalesOrder } from "../api/salesOrders";
import { SalesOrderHistory } from "../components/SalesOrderHistory";
import { SalesOrderLinesReadonly } from "../components/SalesOrderLinesReadonly";
import { SalesOrderStatusBadge } from "../components/SalesOrderStatusBadge";
import { useBranchUser } from "../hooks/useBranchUser";

export function SalesOrderDetailPage() {
  const { soNumber = "" } = useParams();
  const navigate = useNavigate();
  const { isBranch, isBranchManager, isLoading: sessionLoading } = useBranchUser();
  const { data: order, isLoading } = useSalesOrder(soNumber);

  const submitReq = useSubmitSalesOrder();
  const del = useDeleteSalesOrder();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleSubmit = async () => {
    try {
      await submitReq.mutateAsync(soNumber);
      navigate("/sales-orders");
    } catch {
      // 실패 메시지는 에러 배너에서 표시
    }
  };

  const handleDelete = async () => {
    try {
      await del.mutateAsync(soNumber);
      navigate("/sales-orders");
    } catch {
      // 실패 메시지는 다이얼로그에서 표시
    }
  };

  if (!sessionLoading && !isBranch) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        지점 발주 요청은 지점 직원(BRANCH) 전용 화면입니다.
      </div>
    );
  }

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }

  if (!order) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        발주 요청을 불러오지 못했습니다.
      </div>
    );
  }

  const isDraft = order.status === "DRAFT";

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
              내 지점 발주 요청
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

        {isDraft && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="gap-1.5"
              onClick={() => navigate(`/sales-orders/${order.soNumber}/edit`)}
            >
              <Pencil className="size-4" />
              수정
            </Button>
            {isBranchManager && (
              <Button className="gap-1.5" disabled={submitReq.isPending} onClick={handleSubmit}>
                <Send className="size-4" />
                {submitReq.isPending ? "제출 중…" : "제출"}
              </Button>
            )}
            <Button variant="destructive" className="gap-1.5" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-4" />
              삭제
            </Button>
          </div>
        )}
      </div>

      {submitReq.error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(submitReq.error)}
        </div>
      )}

      {/* 본문 + 우측 변경 이력 */}
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* 요청 정보 */}
          <div className="rounded-xl border bg-card p-5">
            <div className="mb-4 flex items-center gap-2">
              <p className="text-sm font-medium text-muted-foreground">요청 정보</p>
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                {order.soNumber}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5">
              <Field>
                <FieldLabel>요청 지점 (출고창고)</FieldLabel>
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

          {/* 요청 품목 (읽기 전용) */}
          <SalesOrderLinesReadonly lines={order.lines} />

          {/* 합계 */}
          <div className="flex items-center justify-between rounded-xl border bg-card px-5 py-4">
            <p className="text-sm text-muted-foreground">
              총 라인 {order.totalLineCount}건 · 총 수량{" "}
              {order.totalItemQuantity.toLocaleString("ko-KR")}
            </p>
          </div>
        </div>

        <SalesOrderHistory history={order.history} />
      </div>

      {/* 삭제 확인 */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>발주 요청 삭제</DialogTitle>
            <DialogDescription>
              {order.soNumber} 요청을 삭제하시겠어요? 이 작업은 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          {del.error && <p className="text-sm text-destructive">{getApiErrorMessage(del.error)}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
              취소
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={del.isPending}
              className="gap-1.5"
            >
              <Trash2 className="size-4" />
              {del.isPending ? "삭제 중…" : "삭제"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
