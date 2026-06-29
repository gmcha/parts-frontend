import { Ban, Check, ChevronLeft, Pencil, Trash2, XCircle } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { Button } from "@/components/ui/button";
import { useSalesUser } from "@/features/sales-orders/hooks/useSalesUser";
import { useBackFrom } from "@/hooks/useBackFrom";
import { getApiErrorMessage, isNotFoundError } from "@/lib/apiError";

import { useConfirmOrder } from "../api/orderMutations";
import { useOrder } from "../api/orders";
import { CancelOrderDialog } from "../components/CancelOrderDialog";
import { DeleteOrderDialog } from "../components/DeleteOrderDialog";
import { OrderDetailLines } from "../components/OrderDetailLines";
import { OrderHistoryTimeline } from "../components/OrderHistoryTimeline";
import { OrderStatusBadge } from "../components/OrderStatusBadge";
import { ReceiveOrderDialog } from "../components/ReceiveOrderDialog";
import { RejectOrderDialog } from "../components/RejectOrderDialog";
import { ORDER_STATUS_LABEL, type OrderStatus } from "../schemas/order";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  );
}

// 진행 단계 (취소 제외). 라벨은 ORDER_STATUS_LABEL과 동기화.
const PROGRESS_STAGES = ["DRAFT", "CONFIRMED", "RECEIVED"] as const;

function ProgressStages({ status }: { status: OrderStatus }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {PROGRESS_STAGES.map((stage, i) => (
        <span key={stage} className="flex items-center gap-1">
          {i > 0 && <span className="text-muted-foreground">→</span>}
          <span
            className={stage === status ? "font-semibold text-blue-600" : "text-muted-foreground"}
          >
            {ORDER_STATUS_LABEL[stage]}
          </span>
        </span>
      ))}
    </div>
  );
}

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  // 작업 이력 등에서 진입했으면 뒤로 가기를 그곳으로(브레드크럼은 구매 요청 현황 그대로).
  const backPath = useBackFrom("/purchase-orders");
  const { data, isLoading, error } = useOrder(id);
  const { mutate: confirmOrder, isPending: isConfirming, error: confirmError } = useConfirmOrder();
  // 구매 승인·거절은 승인 권한자(ADMIN·HQ_MANAGER)만. 본사 스태프(HQ_STAFF)에겐 노출하지 않는다.
  const { isHqApprover } = useSalesUser();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }

  if (!data) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        {isNotFoundError(error) ? "이미 삭제된 발주입니다." : "발주 정보를 불러오지 못했습니다."}
      </div>
    );
  }

  const orderedTotal = data.lines.reduce((s, l) => s + l.orderedQty, 0);
  const receivedTotal = data.lines.reduce((s, l) => s + l.receivedQty, 0);
  const receivingRate = orderedTotal === 0 ? 0 : Math.round((receivedTotal / orderedTotal) * 100);
  // 상태별 가능한 동작 (백엔드 가드와 일치)
  const isDraft = data.status === "DRAFT"; // 수정·확정·삭제(물리)
  const isConfirmed = data.status === "CONFIRMED"; // 입고·취소
  const hasActions = isDraft || isConfirmed;
  const rejectedEntry = data.history.find((h) => h.status === "REJECTED"); // 반려자·시간(이력에서)

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            업무 › 구매 관리 ›{" "}
            <Link to="/purchase-orders" className="hover:underline">
              구매 요청 현황
            </Link>{" "}
            › {data.poNo}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <Link
              to={backPath}
              aria-label="목록으로"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <h1 className="text-2xl font-bold">{data.poNo}</h1>
            <OrderStatusBadge status={data.status} />
          </div>
        </div>
        {/* 동작 가능한 상태(DRAFT·CONFIRMED)에서만 액션 노출. RECEIVED·CANCELED는 버튼 없음 */}
        {hasActions && (
          <div className="flex gap-2">
            {isDraft && (
              <Button
                variant="outline"
                className="gap-1.5"
                onClick={() => navigate(`/purchase-orders/${id}/edit`)}
              >
                <Pencil className="size-4" />
                수정
              </Button>
            )}
            {/* DRAFT 제거는 물리 삭제로만 (취소는 CONFIRMED 전용 — 백엔드 가드) */}
            {isDraft && (
              <Button variant="destructive" className="gap-1.5" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="size-4" />
                삭제
              </Button>
            )}
            {isConfirmed && (
              <Button variant="destructive" className="gap-1.5" onClick={() => setCancelOpen(true)}>
                <Ban className="size-4" />
                발주 취소
              </Button>
            )}
            {isDraft && isHqApprover && (
              <Button
                variant="outline"
                className="gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                onClick={() => setRejectOpen(true)}
              >
                <XCircle className="size-4" />
                구매 승인 거절
              </Button>
            )}
            {isDraft && isHqApprover && (
              <Button className="gap-1.5" disabled={isConfirming} onClick={() => confirmOrder(id)}>
                <Check className="size-4" />
                {isConfirming ? "승인 중…" : "구매 승인"}
              </Button>
            )}
            {isConfirmed && <ReceiveOrderDialog order={data} />}
          </div>
        )}
      </div>

      <CancelOrderDialog poNo={data.poNo} open={cancelOpen} onOpenChange={setCancelOpen} />
      <RejectOrderDialog poNo={data.poNo} open={rejectOpen} onOpenChange={setRejectOpen} />
      <DeleteOrderDialog
        poNo={data.poNo}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => navigate("/purchase-orders")}
      />

      {/* 발주 확정 실패 안내 */}
      {confirmError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(confirmError)}
        </div>
      )}

      {/* 반려됨 — 사유·반려자·시간 (비활성화 배너처럼 상시 표시) */}
      {data.status === "REJECTED" && (
        <div className="rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-amber-900">
          <div className="flex items-center gap-1.5 text-sm font-medium">
            <XCircle className="size-4" />
            반려된 발주입니다
          </div>
          {data.rejectReason && <p className="mt-1 text-sm">사유 · {data.rejectReason}</p>}
          {rejectedEntry && (
            <p className="mt-0.5 text-xs text-amber-700">
              반려자 {rejectedEntry.by} · {rejectedEntry.at}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* 좌측 본문 */}
        <div className="flex flex-col gap-6">
          {/* 주문 정보 */}
          <div className="rounded-lg border border-border p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">주문 정보</p>
              <p className="text-xs text-muted-foreground">최종 수정 · {data.lastModifiedAt}</p>
            </div>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
              <Field label="공급사">
                {data.vendorName}
                <div className="text-xs text-muted-foreground">{data.vendorCode}</div>
              </Field>
              <Field label="필요 창고">
                {data.warehouseName}
                <div className="text-xs text-muted-foreground">{data.warehouseCode}</div>
              </Field>
              <Field label="등록일">{data.createdAt}</Field>
              <Field label="작성자">
                {data.author}
                <div className="text-xs text-muted-foreground">{data.authorCode}</div>
              </Field>
              <Field label="확정자">
                {data.confirmer ? (
                  <>
                    {data.confirmer}
                    <div className="text-xs text-muted-foreground">{data.confirmerCode}</div>
                  </>
                ) : (
                  "—"
                )}
              </Field>
              <Field label="진행 단계">
                <ProgressStages status={data.status} />
              </Field>
              <Field label="총 금액">
                <span className="font-semibold text-primary">
                  ₩{data.totalAmount.toLocaleString("ko-KR")}
                </span>
                <div className="text-xs text-muted-foreground">(VAT 별도)</div>
              </Field>
            </div>
          </div>

          {/* 주문 품목 */}
          <div className="rounded-lg border border-border">
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">주문 품목</p>
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  {data.lines.length} 라인
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                입고 진행률 <span className="font-bold text-foreground">{receivingRate}%</span>
                {data.status === "RECEIVED" && data.receivedAt && (
                  <span className="ml-2 text-emerald-700">· 입고 완료 {data.receivedAt}</span>
                )}
              </p>
            </div>
            <OrderDetailLines lines={data.lines} />
            <div className="flex items-center justify-between border-t px-5 py-4">
              <p className="text-sm text-muted-foreground">
                총 품목 수{" "}
                <span className="font-medium text-foreground">{data.lines.length}종</span> · 발주
                수량{" "}
                <span className="font-medium text-foreground">
                  {orderedTotal.toLocaleString("ko-KR")}
                </span>{" "}
                · 입고 수량{" "}
                <span className="font-medium text-foreground">
                  {receivedTotal.toLocaleString("ko-KR")}
                </span>
              </p>
              <p className="text-lg font-bold">
                총 금액{" "}
                <span className="text-primary">₩{data.totalAmount.toLocaleString("ko-KR")}</span>
              </p>
            </div>
          </div>
        </div>

        {/* 우측 변경 이력 */}
        <OrderHistoryTimeline history={data.history} />
      </div>
    </div>
  );
}
