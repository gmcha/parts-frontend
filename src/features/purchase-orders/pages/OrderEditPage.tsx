import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Check, Maximize2, Minimize2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";
import { toastSuccess } from "@/lib/toast";

import { fetchItemOptionBySku, type ItemOption } from "../api/itemOptions";
import { useVendorOptions, useWarehouseOptions } from "../api/orderFormData";
import { useUpdateOrder } from "../api/orderMutations";
import { useOrder } from "../api/orders";
import {
  type ShortageStock,
  useShortageStocks,
  useWarehouseShortageCounts,
} from "../api/shortageStocks";
import { CatalogPanel } from "../components/CatalogPanel";
import { type CreateOrderInput, createOrderSchema } from "../schemas/order";

const toLine = (opt: ItemOption, qty: number): CreateOrderInput["lines"][number] => ({
  partId: opt.id,
  partCode: opt.code,
  partName: opt.name,
  unit: opt.unit,
  qty,
  unitPrice: opt.unitPrice,
});

export function OrderEditPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false); // 발주서 펼치기(좌측 숨김)
  const { data: order, isLoading } = useOrder(id);
  const { data: vendors = [] } = useVendorOptions();
  const { data: warehouses = [] } = useWarehouseOptions();
  const { data: shortageCounts = {} } = useWarehouseShortageCounts();
  const { mutateAsync, isPending, error } = useUpdateOrder();

  const form = useForm<CreateOrderInput>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      vendorId: "",
      warehouseId: "",
      memo: "",
      lines: [],
    },
  });

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    reset,
    formState: { errors },
  } = form;

  // 라인 배열 단일 소유 — 좌측 카탈로그 '담기'도 이 인스턴스를 공유한다.
  const { fields, remove, replace } = useFieldArray({ control, name: "lines" });

  // 상세 조회 결과로 폼 프리필
  useEffect(() => {
    if (!order) return;
    reset({
      vendorId: order.vendorCode,
      warehouseId: order.warehouseCode,
      memo: order.memo ?? "",
      lines: order.lines.map((l) => ({
        partId: l.partCode, // item id를 모르므로 sku를 식별자로 사용
        partCode: l.partCode,
        partName: l.partName,
        unit: l.unit,
        qty: l.orderedQty,
        unitPrice: l.unitPrice,
      })),
    });
  }, [order, reset]);

  const vendorId = useWatch({ control, name: "vendorId" });
  const warehouseId = useWatch({ control, name: "warehouseId" });
  const lines = useWatch({ control, name: "lines" });
  const totalAmount = (lines ?? []).reduce(
    (sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
    0,
  );

  const selectedWarehouse = warehouses.find((w) => w.id === warehouseId);
  const addedCodes = (lines ?? []).map((l) => l.partCode).filter(Boolean);

  // 담긴 품목 충분도 색 표시용 — 부족/품절 SKU의 현재고·안전재고 맵(카탈로그와 캐시 공유).
  // 이 맵에 없는 SKU = 정상(이미 안전재고 이상)이라 충분으로 본다.
  const { data: shortageStocks } = useShortageStocks(selectedWarehouse?.warehouseId);
  const stockBySku = new Map((shortageStocks ?? []).map((s) => [s.sku, s]));
  // 현재고 + 담은 수량이 안전재고 이상이면 충분(초록), 아니면 부족(주황).
  const isSufficient = (partCode?: string, qty?: number) => {
    const st = partCode ? stockBySku.get(partCode) : undefined;
    if (!st) return true; // 부족 목록에 없음 → 정상 재고
    return st.currentStock + (Number(qty) || 0) >= st.safetyStock;
  };

  // 부족 재고 '담기' — sku로 부품 마스터 해석 후 부족분 수량으로 라인 추가 (중복 제외)
  const addShortage = async (item: ShortageStock) => {
    const opt = await fetchItemOptionBySku(item.sku);
    if (!opt) return; // 부품 마스터에 없으면 스킵
    const cur = getValues("lines");
    if (cur.some((l) => l.partCode === opt.code)) return;
    replace([...cur, toLine(opt, item.shortageQty)]);
  };

  // 부족분 전체 담기 — 일괄 해석 후 중복 제외하고 한 번에 추가
  const addAllShortage = async (items: ShortageStock[]) => {
    const opts = await Promise.all(items.map((it) => fetchItemOptionBySku(it.sku)));
    const cur = getValues("lines");
    const existing = new Set(cur.map((l) => l.partCode));
    const newLines = items
      .map((it, i) => ({ it, opt: opts[i] }))
      .filter(({ it, opt }) => opt !== null && !existing.has(it.sku))
      .map(({ it, opt }) => toLine(opt!, it.shortageQty));
    if (newLines.length === 0) return;
    replace([...cur, ...newLines]);
  };

  // 전체 품목 '담기' — 수량 1로 라인 추가 (중복 제외)
  const addItem = (opt: ItemOption) => {
    const cur = getValues("lines");
    if (cur.some((l) => l.partCode === opt.code)) return;
    replace([...cur, toLine(opt, 1)]);
  };

  // 체크 해제 — 발주서에서 해당 partCode 라인 제거
  const removeLine = (code: string) => {
    const idx = getValues("lines").findIndex((l) => l.partCode === code);
    if (idx >= 0) remove(idx);
  };

  const submit = handleSubmit(async (values: CreateOrderInput) => {
    try {
      await mutateAsync({ poNo: id, input: values });
      toastSuccess("저장했습니다.");
      navigate(`/purchase-orders/${id}`);
    } catch {
      // 실패 메시지는 아래 에러 배너(mutation.error)에서 표시
    }
  });

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }

  if (!order) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        발주 정보를 불러오지 못했습니다.
      </div>
    );
  }

  // DRAFT 상태에서만 수정 가능 — 다른 상태로 직접 진입 시 상세로 돌려보냄
  if (order.status !== "DRAFT") {
    return (
      <div className="flex flex-col items-center gap-3 p-10 text-center">
        <p className="text-sm text-muted-foreground">
          {order.poNo}는 임시저장(DRAFT) 상태에서만 수정할 수 있습니다.
        </p>
        <Button variant="outline" onClick={() => navigate(`/purchase-orders/${id}`)}>
          상세로 돌아가기
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            업무 › 구매 관리 ›{" "}
            <Link to="/purchase-orders" className="hover:underline">
              구매 요청 현황
            </Link>{" "}
            ›{" "}
            <Link to={`/purchase-orders/${order.poNo}`} className="hover:underline">
              {order.poNo}
            </Link>{" "}
            › 수정
          </p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold">구매 요청 수정</h1>
            <span className="rounded-md bg-muted px-2 py-0.5 text-sm font-medium">
              {order.poNo}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="destructive"
            className="gap-1.5"
            onClick={() => navigate(`/purchase-orders/${id}`)}
          >
            <X className="size-4" />
            취소
          </Button>
          <Button type="submit" className="gap-1.5" disabled={isPending}>
            <Check className="size-4" />
            {isPending ? "저장 중…" : "저장"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(error)}
        </div>
      )}

      {/* 7:3 — 좌: 카탈로그 둘러보기 / 우: 발주서. 펼치면 좌측 숨기고 우측 가득. */}
      <div
        className={`grid grid-cols-1 gap-8 transition-[grid-template-columns] duration-300 ease-in-out ${
          expanded ? "lg:grid-cols-[0fr_1fr]" : "lg:grid-cols-[7fr_3fr]"
        }`}
      >
        {/* 좌측 — 품목 둘러보기 (겉 박스 없음, 아코디언이 박스) */}
        <div
          className={`min-w-0 transition-opacity duration-300 ${
            expanded ? "overflow-hidden opacity-0 lg:pointer-events-none" : "opacity-100"
          }`}
        >
          <CatalogPanel
            warehouseId={selectedWarehouse?.warehouseId}
            addedCodes={addedCodes}
            onAddShortage={addShortage}
            onAddAllShortage={addAllShortage}
            onAddItem={addItem}
            onRemove={removeLine}
            warehouses={warehouses}
            warehouseValue={warehouseId}
            onWarehouseChange={(v) => setValue("warehouseId", v, { shouldValidate: true })}
          />
        </div>

        {/* 우측 섹션 — 발주서 (겉 박스, 내부는 구분선으로만 분리) */}
        <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm lg:sticky lg:top-4 lg:self-start">
          <header className="flex items-start justify-between border-b bg-muted/30 px-5 py-3.5">
            <div>
              <h2 className="text-base font-bold">발주서</h2>
              <p className="text-xs text-muted-foreground">주문 정보와 담은 품목을 확인하세요</p>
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
            {/* 주문 정보 */}
            <div className="flex flex-col gap-5 px-5 py-6">
              <p className="text-sm font-semibold text-muted-foreground">주문 정보</p>
              <Field>
                <FieldLabel>공급사 *</FieldLabel>
                <Select
                  value={vendorId}
                  onValueChange={(v) => setValue("vendorId", v ?? "", { shouldValidate: true })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(value: string) => {
                        const vendor = vendors.find((x) => x.id === value);
                        if (!vendor)
                          return <span className="text-muted-foreground">공급사 선택</span>;
                        return (
                          <span className="flex items-center gap-1.5">
                            {vendor.label}
                            <span className="text-xs text-muted-foreground">{vendor.id}</span>
                          </span>
                        );
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {vendors.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.label}
                        <span className="ml-1.5 text-xs text-muted-foreground">{v.id}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError errors={[errors.vendorId]} />
              </Field>

              <Field>
                <FieldLabel>필요 창고 *</FieldLabel>
                <Select
                  value={warehouseId}
                  onValueChange={(v) => setValue("warehouseId", v ?? "", { shouldValidate: true })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(value: string) => {
                        const w = warehouses.find((x) => x.id === value);
                        if (!w)
                          return <span className="text-muted-foreground">필요 창고 선택</span>;
                        return (
                          <span className="flex items-center gap-1.5">
                            {w.label}
                            <span className="text-xs text-muted-foreground">{w.id}</span>
                            {(shortageCounts[w.id] ?? 0) > 0 && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">
                                <AlertTriangle className="size-3" />
                                부족 {shortageCounts[w.id]}
                              </span>
                            )}
                          </span>
                        );
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses.map((w) => {
                      const sc = shortageCounts[w.id] ?? 0;
                      return (
                        <SelectItem key={w.id} value={w.id}>
                          {w.label}
                          <span className="ml-1.5 text-xs text-muted-foreground">{w.id}</span>
                          {sc > 0 && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">
                              <AlertTriangle className="size-3" />
                              부족 {sc}
                            </span>
                          )}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                <FieldError errors={[errors.warehouseId]} />
              </Field>

              <Field>
                <FieldLabel htmlFor="po-edit-memo">메모</FieldLabel>
                <Textarea
                  id="po-edit-memo"
                  rows={2}
                  placeholder="배송 요청사항 등"
                  {...register("memo")}
                />
              </Field>
            </div>

            {/* 담긴 품목 */}
            <div className="flex flex-col gap-3 px-5 py-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-muted-foreground">담긴 품목</p>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    {fields.length}건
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
                    const amount = (Number(line?.qty) || 0) * (Number(line?.unitPrice) || 0);
                    // 담은 수량 반영 후 안전재고 충족 여부 → 좌측 보더 색(초록=충분, 주황=부족).
                    const sufficient = isSufficient(line?.partCode, line?.qty);
                    return (
                      <div
                        key={field.id}
                        className={`flex flex-col gap-2 border-l-2 py-3 pl-3 first:pt-0 ${
                          sufficient ? "border-emerald-400" : "border-amber-400"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium">{line?.partName}</div>
                            <div className="text-xs text-muted-foreground">
                              {line?.partCode}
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
                            <span className="text-xs text-muted-foreground">수량</span>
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
                        <div className="text-right text-sm font-semibold">
                          ₩{amount.toLocaleString("ko-KR")}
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
    </form>
  );
}
