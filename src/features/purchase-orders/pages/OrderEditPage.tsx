import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Check, X } from "lucide-react";
import { useEffect } from "react";
import { FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useNavigate, useParams } from "react-router";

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

import { useVendorOptions, useWarehouseOptions } from "../api/orderFormData";
import { useUpdateOrder } from "../api/orderMutations";
import { useOrder } from "../api/orders";
import { OrderFormLines } from "../components/OrderFormLines";
import { type CreateOrderInput, createOrderSchema } from "../schemas/order";

export function OrderEditPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: order, isLoading } = useOrder(id);
  const { data: vendors = [] } = useVendorOptions();
  const { data: warehouses = [] } = useWarehouseOptions();
  const { mutateAsync, isPending, error } = useUpdateOrder();

  const form = useForm<CreateOrderInput>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      vendorId: "",
      expectedAt: "",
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
    reset,
    formState: { errors },
  } = form;

  // 라인 배열 단일 소유 → OrderFormLines에 내려줌 (등록 페이지와 동일 구조)
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  // 상세 조회 결과로 폼 프리필
  useEffect(() => {
    if (!order) return;
    reset({
      vendorId: order.vendorCode,
      expectedAt: order.expectedAt ?? "",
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
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const totalAmount = lines.reduce(
    (sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
    0,
  );

  const submit = handleSubmit(async (values: CreateOrderInput) => {
    try {
      await mutateAsync({ poNo: id, input: values });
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
          {order.poNo}는 발주 준비(DRAFT) 상태에서만 수정할 수 있습니다.
        </p>
        <Button variant="outline" onClick={() => navigate(`/purchase-orders/${id}`)}>
          상세로 돌아가기
        </Button>
      </div>
    );
  }

  const todayStr = format(new Date(), "yyyy-MM-dd"); // 로컬 기준(UTC 변환 시 하루 밀림 방지)

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">구매 발주 › 구매 발주 수정</p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold">구매 발주 수정</h1>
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

      {/* 저장 실패 안내 */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(error)}
        </div>
      )}

      {/* 주문 정보 */}
      <div className="rounded-lg border border-border/40 p-5">
        <div className="mb-4 flex items-center gap-2">
          <p className="text-sm font-medium text-muted-foreground">주문 정보</p>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{order.poNo}</span>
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
            <FieldLabel htmlFor="po-edit-expected">도착 예정일 *</FieldLabel>
            <Input id="po-edit-expected" type="date" min={todayStr} {...register("expectedAt")} />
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
                      </span>
                    );
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {warehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.label}
                    <span className="ml-1.5 text-xs text-muted-foreground">{w.id}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError errors={[errors.warehouseId]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="po-edit-memo">메모</FieldLabel>
            <Textarea
              id="po-edit-memo"
              rows={1}
              placeholder="배송 요청사항 등"
              {...register("memo")}
            />
          </Field>
        </FieldGroup>
      </div>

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
