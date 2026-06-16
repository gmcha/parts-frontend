import { GripVertical, Plus, X } from "lucide-react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { PartOption } from "../api/orderFormData";
import type { CreateOrderInput } from "../schemas/order";

export const MAX_LINES = 30;

const EMPTY_LINE: CreateOrderInput["lines"][number] = {
  partId: "",
  partCode: "",
  partName: "",
  unit: "",
  qty: 1,
  unitPrice: 0,
};

export function OrderFormLines({ parts }: { parts: PartOption[] }) {
  const { control, register, setValue } = useFormContext<CreateOrderInput>();
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const lines = useWatch({ control, name: "lines" });

  const selectPart = (index: number, partId: string) => {
    const part = parts.find((p) => p.id === partId);
    if (!part) return;
    setValue(`lines.${index}.partId`, part.id, { shouldValidate: true });
    setValue(`lines.${index}.partCode`, part.code);
    setValue(`lines.${index}.partName`, part.name);
    setValue(`lines.${index}.unit`, part.unit);
    setValue(`lines.${index}.unitPrice`, part.unitPrice);
  };

  return (
    <div className="rounded-xl border bg-card">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">주문 품목</p>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {fields.length} / {MAX_LINES} 라인
          </span>
        </div>
        <button
          type="button"
          disabled={fields.length >= MAX_LINES}
          onClick={() => append({ ...EMPTY_LINE })}
          className="flex items-center gap-1 text-sm text-primary hover:underline disabled:opacity-50"
        >
          <Plus className="size-4" />
          라인 추가
        </button>
      </div>

      <div className="grid grid-cols-[auto_1fr_120px_90px_110px_140px_auto] items-center gap-3 border-y bg-muted/30 px-5 py-2 text-xs text-muted-foreground">
        <span className="w-4" />
        <span>부품</span>
        <span>단위</span>
        <span className="text-right">수량</span>
        <span className="text-right">단가</span>
        <span className="text-right">금액</span>
        <span className="w-6" />
      </div>

      {fields.map((field, index) => {
        const line = lines?.[index];
        const amount = (Number(line?.qty) || 0) * (Number(line?.unitPrice) || 0);
        return (
          <div
            key={field.id}
            className="grid grid-cols-[auto_1fr_120px_90px_110px_140px_auto] items-center gap-3 border-b px-5 py-3"
          >
            <GripVertical className="size-4 text-muted-foreground" />
            <div>
              <Select value={line?.partId || ""} onValueChange={(v) => v && selectPart(index, v)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="부품 선택" />
                </SelectTrigger>
                <SelectContent>
                  {parts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {line?.partCode && (
                <p className="mt-1 text-xs text-muted-foreground">{line.partCode}</p>
              )}
            </div>
            <span className="text-sm text-muted-foreground">{line?.unit || "—"}</span>
            <Input
              type="number"
              min={1}
              className="text-right"
              {...register(`lines.${index}.qty`, { valueAsNumber: true })}
            />
            <Input
              type="number"
              min={0}
              className="text-right"
              {...register(`lines.${index}.unitPrice`, { valueAsNumber: true })}
            />
            <span className="text-right text-sm font-semibold">
              ₩{amount.toLocaleString("ko-KR")}
            </span>
            <button
              type="button"
              onClick={() => remove(index)}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        disabled={fields.length >= MAX_LINES}
        onClick={() => append({ ...EMPTY_LINE })}
        className="flex w-full items-center justify-center gap-1 py-4 text-sm text-muted-foreground hover:bg-muted/40 disabled:opacity-50"
      >
        <Plus className="size-4" />
        라인 추가
      </button>
    </div>
  );
}
