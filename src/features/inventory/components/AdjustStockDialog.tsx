import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";

import { useAdjustStock } from "../api/stockMutations";
import type { StockListItem } from "../schemas/stock";

// 4유형은 화면 입력 방식 차이일 뿐, 백엔드엔 목표수량(actualQuantity)으로 환산해 보낸다 (docs C1/C2)
const adjustFormSchema = z.object({
  type: z.enum(["INCREASE", "DECREASE", "SET", "AUDIT"]),
  quantity: z
    .number({ message: "수량을 입력하세요" })
    .int("정수로 입력하세요")
    .min(0, "수량은 0 이상이어야 합니다"),
  reason: z
    .string()
    .trim()
    .min(1, "조정 사유를 입력하세요")
    .max(200, "조정 사유는 200자 이내로 입력하세요"),
});

type AdjustFormValues = z.infer<typeof adjustFormSchema>;
type AdjustType = AdjustFormValues["type"];

const ADJUST_TYPES: { value: AdjustType; label: string }[] = [
  { value: "INCREASE", label: "+ 증가" },
  { value: "DECREASE", label: "- 감소" },
  { value: "SET", label: "설정" },
  { value: "AUDIT", label: "실사 보정" },
];

const DEFAULTS: AdjustFormValues = { type: "INCREASE", quantity: 0, reason: "" };

function computeActual(type: AdjustType, current: number, qty: number): number {
  switch (type) {
    case "INCREASE":
      return current + qty;
    case "DECREASE":
      return current - qty;
    case "SET":
    case "AUDIT":
      return qty;
  }
}

interface Props {
  stock: StockListItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AdjustStockDialog({ stock, open, onOpenChange }: Props) {
  const { mutateAsync, isPending, error, reset: resetMutation } = useAdjustStock();

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm<AdjustFormValues>({
    resolver: zodResolver(adjustFormSchema),
    defaultValues: DEFAULTS,
  });

  useEffect(() => {
    if (open) reset(DEFAULTS);
    else resetMutation();
  }, [open, reset, resetMutation]);

  const type = watch("type");
  const quantity = watch("quantity");
  const predicted = Number.isFinite(quantity)
    ? computeActual(type, stock.currentStock, quantity)
    : null;
  const predictedInvalid = predicted !== null && predicted < 0;

  const onSubmit = async (values: AdjustFormValues) => {
    const actual = computeActual(values.type, stock.currentStock, values.quantity);
    if (actual < 0) {
      setError("quantity", { message: "예상 재고는 0 이상이어야 합니다" });
      return;
    }
    try {
      await mutateAsync({ stockId: stock.id, actualQuantity: actual, reason: values.reason });
      onOpenChange(false);
    } catch {
      // 실패 메시지는 아래 배너에서 표시
    }
  };

  const quantityLabel = type === "INCREASE" || type === "DECREASE" ? "수량 *" : "목표 수량 *";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>재고 조정</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          {/* 대상(부품·창고·현재고)은 선택된 재고로 고정 */}
          <div className="rounded-lg bg-muted/40 p-4 text-sm">
            <div className="font-medium">{stock.itemName}</div>
            <div className="text-xs text-muted-foreground">
              {stock.sku} · {stock.warehouseName}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              현재고 <span className="font-semibold text-foreground">{stock.currentStock}</span>
            </div>
          </div>

          <Field>
            <FieldLabel>조정 유형 *</FieldLabel>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <div className="grid grid-cols-4 gap-2">
                  {ADJUST_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => field.onChange(t.value)}
                      className={cn(
                        "rounded-md border px-2 py-1.5 text-sm transition-colors",
                        field.value === t.value
                          ? "border-primary bg-primary/10 font-medium text-primary"
                          : "border-border text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              )}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="adjust-qty">{quantityLabel}</FieldLabel>
            <Input
              id="adjust-qty"
              type="number"
              min={0}
              placeholder="0"
              {...register("quantity", { valueAsNumber: true })}
            />
            <FieldError errors={[errors.quantity]} />
          </Field>

          {/* 조정 후 예상 재고 */}
          <div className="flex items-center justify-between rounded-lg border border-border/40 px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">조정 후 예상 재고</span>
            <span className={cn("text-lg font-bold", predictedInvalid && "text-red-600")}>
              {predicted ?? "—"}
            </span>
          </div>

          <Field>
            <FieldLabel htmlFor="adjust-reason">사유 *</FieldLabel>
            <Textarea
              id="adjust-reason"
              maxLength={200}
              rows={2}
              placeholder="입고 누락, 파손, 실사 보정 등"
              {...register("reason")}
            />
            <FieldError errors={[errors.reason]} />
          </Field>

          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            조정은 즉시 반영되며 재고 이력에 기록됩니다.
          </p>

          {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={isPending || predictedInvalid}>
              {isPending ? "저장 중…" : "조정 저장"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
