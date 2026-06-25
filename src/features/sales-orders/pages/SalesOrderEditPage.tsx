import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, Save, Send, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";

import {
  useDeleteSalesOrder,
  useSubmitSalesOrder,
  useUpdateSalesOrder,
} from "../api/salesOrderMutations";
import { useSalesOrder } from "../api/salesOrders";
import { SalesOrderFormLines } from "../components/SalesOrderFormLines";
import { useSalesUser } from "../hooks/useSalesUser";
import { useSoNav } from "../hooks/useSoNav";
import type { SalesOrderInput } from "../schemas/salesOrder";
import { salesOrderInputSchema } from "../schemas/salesOrder";

export function SalesOrderEditPage() {
  const { soNumber = "" } = useParams();
  const navigate = useNavigate();
  const { listPath, detailPath, group, listLabel } = useSoNav();
  const { isBranch, isBranchManager, isLoading: sessionLoading } = useSalesUser();
  // 지점 사용자에게만 상세 조회 (수정은 지점 전용)
  const { data: order, isLoading } = useSalesOrder(soNumber, !sessionLoading && isBranch);

  const update = useUpdateSalesOrder();
  const submitReq = useSubmitSalesOrder();
  const del = useDeleteSalesOrder();

  const [deleteOpen, setDeleteOpen] = useState(false);

  const form = useForm<SalesOrderInput>({
    resolver: zodResolver(salesOrderInputSchema),
    defaultValues: { note: "", lines: [] },
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = form;

  // 상세 조회 결과로 폼 프리필
  useEffect(() => {
    if (!order) return;
    reset({ note: order.note ?? "", lines: order.lines });
  }, [order, reset]);

  const lines = useWatch({ control, name: "lines" });
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);

  // 임시저장 — 수정 내용만 저장하고 머무름
  const saveDraft = handleSubmit(async (values: SalesOrderInput) => {
    try {
      await update.mutateAsync({ soNumber, input: values });
    } catch {
      // 실패 메시지는 에러 배너에서 표시
    }
  });

  // 요청 제출 — 저장 후 DRAFT → REQUESTED 전이, 목록으로 이동
  const submitRequest = handleSubmit(async (values: SalesOrderInput) => {
    try {
      await update.mutateAsync({ soNumber, input: values });
      await submitReq.mutateAsync(soNumber);
      navigate(listPath);
    } catch {
      // 실패 메시지는 에러 배너에서 표시
    }
  });

  const handleDelete = async () => {
    try {
      await del.mutateAsync(soNumber);
      navigate(listPath);
    } catch {
      // 실패 메시지는 다이얼로그에서 표시
    }
  };

  if (!sessionLoading && !isBranch) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        지점 주문 수정은 지점 직원(BRANCH) 전용입니다.
      </div>
    );
  }

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }

  if (!order) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        주문을 불러오지 못했습니다.
      </div>
    );
  }

  // DRAFT에서만 수정 가능 — 다른 상태 진입 시 목록으로 되돌림
  if (order.status !== "DRAFT") {
    return (
      <div className="flex flex-col items-center gap-3 p-10 text-center">
        <p className="text-sm text-muted-foreground">
          {order.soNumber}는 임시저장(DRAFT) 상태에서만 수정할 수 있습니다.
        </p>
        <Button variant="outline" onClick={() => navigate(listPath)}>
          목록으로 돌아가기
        </Button>
      </div>
    );
  }

  const busy = update.isPending || submitReq.isPending;
  const error = update.error ?? submitReq.error;

  return (
    <form onSubmit={saveDraft} className="flex flex-col gap-6">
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
            ›{" "}
            <button
              type="button"
              onClick={() => navigate(detailPath(order.soNumber))}
              className="hover:text-foreground hover:underline"
            >
              {order.soNumber}
            </button>{" "}
            › 수정
          </p>
          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              aria-label="상세로"
              onClick={() => navigate(detailPath(order.soNumber))}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </button>
            <h1 className="text-2xl font-bold">주문 수정</h1>
            <span className="rounded-md bg-muted px-2 py-0.5 text-sm font-medium">
              {order.soNumber}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="destructive"
            className="gap-1.5"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-4" />
            삭제
          </Button>
          <Button type="submit" variant="outline" className="gap-1.5" disabled={busy}>
            <Save className="size-4" />
            {update.isPending ? "저장 중…" : "저장"}
          </Button>
          {isBranchManager && (
            <Button type="button" className="gap-1.5" disabled={busy} onClick={submitRequest}>
              <Send className="size-4" />
              {submitReq.isPending ? "제출 중…" : "요청 제출"}
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(error)}
        </div>
      )}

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
            <FieldLabel htmlFor="so-edit-note">메모</FieldLabel>
            <Textarea
              id="so-edit-note"
              rows={3}
              placeholder="요청 사유, 우선 출고 사항 등을 본사에 전달"
              {...register("note")}
            />
          </Field>
        </div>
      </div>

      {/* 요청 품목 */}
      <FormProvider {...form}>
        <SalesOrderFormLines warehouseCode={order.warehouse.code} />
      </FormProvider>
      <FieldError errors={[errors.lines]} />

      {/* 합계 */}
      <div className="flex items-center justify-between rounded-lg border border-border/40 px-5 py-4">
        <p className="text-sm text-muted-foreground">
          총 라인 {lines.length}건 · 총 수량 {totalQty.toLocaleString("ko-KR")}
        </p>
      </div>

      {/* 삭제 확인 */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>주문 삭제</DialogTitle>
            <DialogDescription>
              {order.soNumber} 요청을 삭제하시겠어요?
              <br />이 작업은 되돌릴 수 없습니다.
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
    </form>
  );
}
