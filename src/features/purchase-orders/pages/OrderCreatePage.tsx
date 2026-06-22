import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { AlertTriangle, Save, X } from "lucide-react";
import { FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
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

import { fetchItemOptionBySku } from "../api/itemOptions";
import { useVendorOptions, useWarehouseOptions } from "../api/orderFormData";
import { useCreateOrder } from "../api/orderMutations";
import { type ShortageStock, useWarehouseShortageCounts } from "../api/shortageStocks";
import { OrderFormLines } from "../components/OrderFormLines";
import { ShortageSuggestionPanel } from "../components/ShortageSuggestionPanel";
import type { CreateOrderInput } from "../schemas/order";
import { createOrderSchema } from "../schemas/order";

const EMPTY_LINE: CreateOrderInput["lines"][number] = {
  partId: "",
  partCode: "",
  partName: "",
  unit: "",
  qty: 1,
  unitPrice: 0,
};

const DEFAULT_VALUES: CreateOrderInput = {
  vendorId: "",
  expectedAt: "",
  warehouseId: "",
  memo: "",
  lines: [EMPTY_LINE],
};

export function OrderCreatePage() {
  const navigate = useNavigate();
  const { data: vendors = [] } = useVendorOptions();
  const { data: warehouses = [] } = useWarehouseOptions();
  const { data: shortageCounts = {} } = useWarehouseShortageCounts();
  const { mutateAsync, isPending, error } = useCreateOrder();

  const form = useForm<CreateOrderInput>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = form;

  // 라인 배열 단일 소유 — OrderFormLines에 내려주고, 부족 제안 '담기'도 이 인스턴스를 공유(인스턴스 분리 금지).
  const { fields, append, remove, replace } = useFieldArray({ control, name: "lines" });

  const vendorId = useWatch({ control, name: "vendorId" });
  const warehouseId = useWatch({ control, name: "warehouseId" });
  const lines = useWatch({ control, name: "lines" });
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const totalAmount = lines.reduce(
    (sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
    0,
  );

  // 부족 재고 제안: 선택된 입고 창고의 숫자 PK + 이미 담긴 라인 코드
  const selectedWarehouse = warehouses.find((w) => w.id === warehouseId);
  const lineCodes = (lines ?? []).map((l) => l.partCode).filter(Boolean);

  // 채워진 라인(부품 선택된 것)만 추림 — 빈 검색 라인은 항상 맨 아래로 보낸다
  const filledLines = () => getValues("lines").filter((l) => l.partCode);

  // 제안 '담기' — 부품 해석 후 [채워진 라인 + 신규 + 빈 라인]으로 재구성(중복 제외, 빈 라인은 맨 아래)
  const addShortage = async (item: ShortageStock) => {
    const opt = await fetchItemOptionBySku(item.sku);
    if (!opt) return; // 부품 마스터에 없으면 스킵
    const filled = filledLines();
    if (filled.some((l) => l.partCode === opt.code)) return; // 중복 방지
    replace([
      ...filled,
      {
        partId: opt.id,
        partCode: opt.code,
        partName: opt.name,
        unit: opt.unit,
        qty: item.shortageQty,
        unitPrice: opt.unitPrice,
      },
      { ...EMPTY_LINE },
    ]);
  };

  // 전체 담기 — 부품 일괄 해석 후 중복 제외하고 한 번에 재구성, 빈 검색 라인은 맨 아래
  const addAllShortage = async (items: ShortageStock[]) => {
    const opts = await Promise.all(items.map((it) => fetchItemOptionBySku(it.sku)));
    const filled = filledLines();
    const existing = new Set(filled.map((l) => l.partCode));
    const newLines = items
      .map((it, i) => ({ it, opt: opts[i] }))
      .filter(({ it, opt }) => opt !== null && !existing.has(it.sku))
      .map(({ it, opt }) => ({
        partId: opt!.id,
        partCode: opt!.code,
        partName: opt!.name,
        unit: opt!.unit,
        qty: it.shortageQty,
        unitPrice: opt!.unitPrice,
      }));
    if (newLines.length === 0) return;
    replace([...filled, ...newLines, { ...EMPTY_LINE }]);
  };

  // 발주 등록은 항상 DRAFT 생성. 확정(CONFIRMED 전이)은 상세의 "발주 확정"에서 수행.
  const submit = handleSubmit(async (values: CreateOrderInput) => {
    try {
      const { poNo } = await mutateAsync({ input: values, confirm: false });
      navigate(`/purchase-orders/${poNo}`);
    } catch {
      // 실패 메시지는 아래 에러 배너(mutation.error)에서 표시
    }
  });

  const todayStr = format(new Date(), "yyyy-MM-dd"); // 로컬 기준(UTC 변환 시 하루 밀림 방지)

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">구매 발주 › 구매 발주 등록</p>
          <h1 className="mt-1 text-2xl font-bold">구매 발주 등록</h1>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="destructive"
            className="gap-1.5"
            onClick={() => navigate("/purchase-orders")}
          >
            <X className="size-4" />
            취소
          </Button>
          <Button type="submit" className="gap-1.5" disabled={isPending}>
            <Save className="size-4" />
            {isPending ? "처리 중…" : "등록"}
          </Button>
        </div>
      </div>

      {/* 등록 실패 안내 */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(error)}
        </div>
      )}

      {/* 주문 정보 */}
      <div className="rounded-lg border border-border/40 p-5">
        <div className="mb-4 flex items-center gap-2">
          <p className="text-sm font-medium text-muted-foreground">주문 정보</p>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            PO 번호는 저장 시 자동 발급됩니다
          </span>
        </div>

        <FieldGroup className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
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
                    if (!vendor) return <span className="text-muted-foreground">공급사 선택</span>;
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
            <FieldLabel htmlFor="po-expected">도착 예정일 *</FieldLabel>
            <Input id="po-expected" type="date" min={todayStr} {...register("expectedAt")} />
            <FieldError errors={[errors.expectedAt]} />
          </Field>

          <Field>
            <FieldLabel>입고 창고 *</FieldLabel>
            <Select
              value={warehouseId}
              onValueChange={(v) => setValue("warehouseId", v ?? "", { shouldValidate: true })}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(value: string) => {
                    const w = warehouses.find((x) => x.id === value);
                    if (!w) return <span className="text-muted-foreground">입고 창고 선택</span>;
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
            <FieldLabel htmlFor="po-memo">메모</FieldLabel>
            <Textarea
              id="po-memo"
              rows={1}
              placeholder="배송 요청사항, 인패 주신 등"
              {...register("memo")}
            />
          </Field>
        </FieldGroup>
      </div>

      {/* 부족 재고 제안 — 입고 창고 선택 시 그 아래 노출 (보조, 무시 가능) */}
      <ShortageSuggestionPanel
        warehouseId={selectedWarehouse?.warehouseId}
        addedCodes={lineCodes}
        onAdd={addShortage}
        onAddAll={addAllShortage}
      />

      {/* 주문 품목 */}
      <FormProvider {...form}>
        <OrderFormLines fields={fields} append={append} remove={remove} />
      </FormProvider>
      <FieldError errors={[errors.lines]} />

      {/* 합계 */}
      <div className="flex items-end justify-between rounded-lg border border-border/40 px-5 py-4">
        <p className="text-sm text-muted-foreground">
          총 라인 {lines.length}건 · 총 수량 {totalQty.toLocaleString("ko-KR")}
        </p>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">총 금액 (VAT 별도)</p>
          <p className="text-3xl font-bold text-primary">₩{totalAmount.toLocaleString("ko-KR")}</p>
        </div>
      </div>
    </form>
  );
}
