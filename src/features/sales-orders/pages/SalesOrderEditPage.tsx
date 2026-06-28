import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, Maximize2, Minimize2, Save, Send, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";
import { toastSuccess } from "@/lib/toast";

import { fetchItemPriceBySku, type ItemOption } from "../api/itemSearch";
import {
  useDeleteSalesOrder,
  useSubmitSalesOrder,
  useUpdateSalesOrder,
} from "../api/salesOrderMutations";
import { fetchFormItem, useSalesOrder } from "../api/salesOrders";
import type { ShortageStock } from "../api/shortageStocks";
import { SalesCatalogPanel } from "../components/SalesCatalogPanel";
import { StockBadge } from "../components/StockBadge";
import { useSalesUser } from "../hooks/useSalesUser";
import { useSoNav } from "../hooks/useSoNav";
import type { SalesOrderInput } from "../schemas/salesOrder";
import { salesOrderInputSchema } from "../schemas/salesOrder";

const MAX_LINES = 50;

export function SalesOrderEditPage() {
  const { soNumber = "" } = useParams();
  const navigate = useNavigate();
  const { listPath, crumbPath, detailPath, group, listLabel } = useSoNav();
  const { isBranch, isBranchManager, isLoading: sessionLoading } = useSalesUser();
  // 지점 사용자에게만 상세 조회 (수정은 지점 전용)
  const { data: order, isLoading } = useSalesOrder(soNumber, !sessionLoading && isBranch);

  const update = useUpdateSalesOrder();
  const submitReq = useSubmitSalesOrder();
  const del = useDeleteSalesOrder();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [expanded, setExpanded] = useState(false); // 요청서 펼치기(좌측 숨김)

  const form = useForm<SalesOrderInput>({
    resolver: zodResolver(salesOrderInputSchema),
    defaultValues: { note: "", lines: [] },
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = form;

  const { fields, remove, replace } = useFieldArray({ control, name: "lines" });

  // 상세 조회 결과로 폼 프리필
  useEffect(() => {
    if (!order) return;
    reset({ note: order.note ?? "", lines: order.lines });
  }, [order, reset]);

  const lines = useWatch({ control, name: "lines" });
  const totalAmount = (lines ?? []).reduce(
    (sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
    0,
  );
  const warehouseCode = order?.warehouse.code;
  const addedSkus = (lines ?? []).map((l) => l.sku).filter(Boolean);

  // 라인 추가 후 폼 BFF로 재고를, 카탈로그로 단가를 보강한다(접수 화면과 동일).
  const enrich = async (sku: string, needPrice: boolean) => {
    if (!warehouseCode) return;
    try {
      const [r, price] = await Promise.all([
        fetchFormItem(sku, warehouseCode),
        needPrice ? fetchItemPriceBySku(sku) : Promise.resolve(null),
      ]);
      const idx = getValues("lines").findIndex((l) => l.sku === sku);
      if (idx < 0) return;
      setValue(`lines.${idx}.name`, r.name);
      setValue(`lines.${idx}.unit`, r.unit);
      setValue(`lines.${idx}.currentStock`, r.currentStock);
      setValue(`lines.${idx}.safetyStock`, r.safetyStock);
      setValue(`lines.${idx}.stockLevel`, r.stockLevel);
      if (price !== null) setValue(`lines.${idx}.unitPrice`, price);
    } catch {
      // 조회 실패 시 기본 정보만 유지
    }
  };

  const addShortage = (item: ShortageStock) => {
    const cur = getValues("lines");
    if (cur.length >= MAX_LINES || cur.some((l) => l.sku === item.sku)) return;
    replace([
      ...cur,
      {
        sku: item.sku,
        name: item.name,
        unit: "",
        qty: item.suggestQty,
        unitPrice: 0,
        currentStock: item.currentStock,
        safetyStock: item.safetyStock,
        stockLevel: item.level,
      },
    ]);
    void enrich(item.sku, true);
  };

  const addAllShortage = (items: ShortageStock[]) => {
    const cur = getValues("lines");
    const existing = new Set(cur.map((l) => l.sku));
    const room = MAX_LINES - cur.length;
    const fresh = items.filter((it) => !existing.has(it.sku)).slice(0, Math.max(0, room));
    if (fresh.length === 0) return;
    replace([
      ...cur,
      ...fresh.map((it) => ({
        sku: it.sku,
        name: it.name,
        unit: "",
        qty: it.suggestQty,
        unitPrice: 0,
        currentStock: it.currentStock,
        safetyStock: it.safetyStock,
        stockLevel: it.level,
      })),
    ]);
    fresh.forEach((it) => void enrich(it.sku, true));
  };

  const addItem = (opt: ItemOption) => {
    const cur = getValues("lines");
    if (cur.length >= MAX_LINES || cur.some((l) => l.sku === opt.sku)) return;
    replace([
      ...cur,
      {
        sku: opt.sku,
        name: opt.name,
        unit: opt.unit,
        qty: 1,
        unitPrice: opt.unitPrice,
        currentStock: null,
        safetyStock: null,
        stockLevel: null,
      },
    ]);
    void enrich(opt.sku, false);
  };

  const removeLine = (sku: string) => {
    const idx = getValues("lines").findIndex((l) => l.sku === sku);
    if (idx >= 0) remove(idx);
  };

  // 저장 — 수정 내용 저장 후 상세로 이동(편집 화면에 머무르지 않음)
  const saveDraft = handleSubmit(async (values: SalesOrderInput) => {
    try {
      await update.mutateAsync({ soNumber, input: values });
      toastSuccess("저장했습니다.");
      navigate(detailPath(soNumber));
    } catch {
      // 실패 메시지는 에러 배너에서 표시
    }
  });

  // 요청 제출 — 저장 후 DRAFT → REQUESTED 전이, 목록으로 이동
  const submitRequest = handleSubmit(async (values: SalesOrderInput) => {
    try {
      await update.mutateAsync({ soNumber, input: values });
      await submitReq.mutateAsync(soNumber);
      toastSuccess("요청을 제출했습니다.");
      navigate(listPath);
    } catch {
      // 실패 메시지는 에러 배너에서 표시
    }
  });

  const handleDelete = async () => {
    try {
      await del.mutateAsync(soNumber);
      toastSuccess(`${soNumber} 요청을 삭제했습니다.`);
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
              onClick={() => navigate(crumbPath)}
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
            › 구매 요청 수정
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
            <h1 className="text-2xl font-bold">구매 요청 수정</h1>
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

      {/* 7:3 — 좌: 카탈로그 둘러보기 / 우: 요청서. 펼치면 좌측 숨기고 우측 가득. */}
      <div
        className={`grid grid-cols-1 gap-8 transition-[grid-template-columns] duration-300 ease-in-out ${
          expanded ? "lg:grid-cols-[0fr_1fr]" : "lg:grid-cols-[7fr_3fr]"
        }`}
      >
        <div
          className={`min-w-0 transition-opacity duration-300 ${
            expanded ? "overflow-hidden opacity-0 lg:pointer-events-none" : "opacity-100"
          }`}
        >
          <SalesCatalogPanel
            warehouseCode={warehouseCode}
            addedSkus={addedSkus}
            onAddShortage={addShortage}
            onAddAllShortage={addAllShortage}
            onAddItem={addItem}
            onRemove={removeLine}
          />
        </div>

        {/* 우측 섹션 — 요청서 (겉 박스 하나, 내부 박스 없음) */}
        <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm lg:sticky lg:top-4 lg:self-start">
          <header className="flex items-start justify-between border-b bg-muted/30 px-5 py-3.5">
            <div>
              <h2 className="text-base font-bold">요청서</h2>
              <p className="text-xs text-muted-foreground">요청 정보와 담은 품목을 확인하세요</p>
            </div>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? "줄이기" : "펼치기"}
              title={expanded ? "줄이기" : "펼치기"}
              className="hidden shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:block"
            >
              {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
          </header>
          <div className="flex flex-col divide-y">
            {/* 요청 정보 */}
            <div className="flex flex-col gap-5 px-5 py-6">
              <p className="text-sm font-semibold text-muted-foreground">요청 정보</p>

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

            {/* 담긴 품목 */}
            <div className="flex flex-col gap-3 px-5 py-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-muted-foreground">담긴 품목</p>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    {fields.length} / {MAX_LINES}
                  </span>
                  {fields.length > 0 && (
                    <button
                      type="button"
                      onClick={() => replace([])}
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      전체 삭제
                    </button>
                  )}
                </div>
              </div>

              {fields.length === 0 ? (
                <div className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">
                  좌측에서 품목을 담아주세요.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {fields.map((field, index) => {
                    const line = lines?.[index];
                    // 현재고 + 요청 수량이 안전재고 이상이면 충분(초록), 아니면 부족(주황).
                    const sufficient =
                      line?.currentStock == null || line?.safetyStock == null
                        ? true
                        : (Number(line.currentStock) || 0) + (Number(line.qty) || 0) >=
                          line.safetyStock;
                    return (
                      <div
                        key={field.id}
                        className={`flex flex-col gap-2 border-l-2 py-3 pl-3 first:pt-0 ${
                          sufficient ? "border-emerald-400" : "border-amber-400"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium">{line?.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {line?.sku}
                              {line?.unit ? ` · ${line.unit}` : ""}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            aria-label={`라인 ${index + 1} 삭제`}
                            className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <X className="size-4" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <label className="flex items-center gap-1.5">
                            <span className="text-xs text-muted-foreground">요청 수량</span>
                            <Input
                              type="number"
                              min={1}
                              className="h-7 w-16 rounded-none border-0 border-b border-input bg-transparent px-0 text-center shadow-none focus-visible:ring-0"
                              {...register(`lines.${index}.qty`, { valueAsNumber: true })}
                            />
                          </label>
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <span className="text-xs">단가</span>
                            <span>₩{(Number(line?.unitPrice) || 0).toLocaleString("ko-KR")}</span>
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between border-t border-border/50 pt-2">
                          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            {line?.currentStock != null ? (
                              <>
                                현재{" "}
                                <span className="font-semibold text-foreground">
                                  {line.currentStock}
                                </span>
                                <span className="text-muted-foreground/60">·</span>
                                안전 {line.safetyStock ?? "—"}
                                {line.stockLevel && <StockBadge level={line.stockLevel} />}
                              </>
                            ) : (
                              <span>재고 정보 없음</span>
                            )}
                          </span>
                          <span className="text-base font-bold text-foreground">
                            ₩
                            {(
                              (Number(line?.qty) || 0) * (Number(line?.unitPrice) || 0)
                            ).toLocaleString("ko-KR")}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {errors.lines && <FieldError errors={[errors.lines]} />}
            </div>

            {/* 합계 */}
            <div className="flex items-end justify-between px-5 py-6">
              <p className="text-xs text-muted-foreground">총 금액 (VAT 별도)</p>
              <p className="text-3xl font-bold text-primary">
                ₩{totalAmount.toLocaleString("ko-KR")}
              </p>
            </div>
          </div>
        </section>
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
