import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Save, X } from "lucide-react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useCreateOrder } from "../api/orderMutations";
import { OrderFormLines } from "../components/OrderFormLines";
import type { CreateOrderInput } from "../schemas/order";
import { createOrderSchema } from "../schemas/order";

const DEFAULT_VALUES: CreateOrderInput = {
  vendorId: "",
  expectedAt: "",
  warehouseId: "",
  memo: "",
  lines: [{ partId: "", partCode: "", partName: "", unit: "", qty: 1, unitPrice: 0 }],
};

export function OrderCreatePage() {
  const navigate = useNavigate();
  const { data: vendors = [] } = useVendorOptions();
  const { data: warehouses = [] } = useWarehouseOptions();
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
    formState: { errors },
  } = form;

  const vendorId = useWatch({ control, name: "vendorId" });
  const warehouseId = useWatch({ control, name: "warehouseId" });
  const lines = useWatch({ control, name: "lines" });
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const totalAmount = lines.reduce(
    (sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
    0,
  );

  const submit = (confirm: boolean) =>
    handleSubmit(async (values: CreateOrderInput) => {
      try {
        const { poNo } = await mutateAsync({ input: values, confirm });
        navigate(`/purchase-orders/${poNo}`);
      } catch {
        // 실패 메시지는 아래 에러 배너(mutation.error)에서 표시
      }
    });

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={submit(true)} className="flex flex-col gap-6">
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
          <Button
            type="button"
            variant="outline"
            className="gap-1.5"
            disabled={isPending}
            onClick={submit(false)}
          >
            <Save className="size-4" />
            임시저장
          </Button>
          <Button type="submit" className="gap-1.5" disabled={isPending}>
            <Check className="size-4" />
            {isPending ? "처리 중…" : "확정"}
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
      <div className="rounded-xl border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <p className="text-sm font-medium text-muted-foreground">주문 정보</p>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            PO 번호는 저장 시 자동 발급됩니다
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>공급사 *</Label>
            <Select
              value={vendorId}
              onValueChange={(v) => setValue("vendorId", v ?? "", { shouldValidate: true })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="공급사 선택" />
              </SelectTrigger>
              <SelectContent>
                {vendors.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.vendorId && (
              <p className="text-xs text-destructive">{errors.vendorId.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>도착 예정일 *</Label>
            <Input type="date" min={todayStr} {...register("expectedAt")} />
            {errors.expectedAt && (
              <p className="text-xs text-destructive">{errors.expectedAt.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>납품 창고 *</Label>
            <Select
              value={warehouseId}
              onValueChange={(v) => setValue("warehouseId", v ?? "", { shouldValidate: true })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="납품 창고 선택" />
              </SelectTrigger>
              <SelectContent>
                {warehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.warehouseId && (
              <p className="text-xs text-destructive">{errors.warehouseId.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>메모</Label>
            <Textarea rows={1} placeholder="배송 요청사항, 인패 주신 등" {...register("memo")} />
          </div>
        </div>
      </div>

      {/* 주문 품목 */}
      <FormProvider {...form}>
        <OrderFormLines />
      </FormProvider>
      {errors.lines?.message && <p className="text-xs text-destructive">{errors.lines.message}</p>}

      {/* 합계 */}
      <div className="flex items-end justify-between rounded-xl border bg-card px-5 py-4">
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
