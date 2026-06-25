import { Plus, X } from "lucide-react";
import type { FieldArrayWithId, UseFieldArrayAppend, UseFieldArrayRemove } from "react-hook-form";
import { useFormContext, useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";

import type { ItemOption } from "../api/itemOptions";
import type { CreateOrderInput } from "../schemas/order";
import { ItemPicker } from "./ItemPicker";

// 백엔드 제약과 일치 — PurchaseOrderCreateRequest.lines @Size(max = 100)
export const MAX_LINES = 100;

const EMPTY_LINE: CreateOrderInput["lines"][number] = {
  partId: "",
  partCode: "",
  partName: "",
  unit: "",
  qty: 1,
  unitPrice: 0,
};

// 라인 배열(fields/append/remove)은 부모 페이지가 단일 useFieldArray로 소유하고 내려준다.
// (부족 제안 '담기'가 같은 인스턴스로 append해야 리스트에 반영되므로 — 인스턴스 분리 금지)
interface Props {
  fields: FieldArrayWithId<CreateOrderInput, "lines", "id">[];
  append: UseFieldArrayAppend<CreateOrderInput, "lines">;
  remove: UseFieldArrayRemove;
}

export function OrderFormLines({ fields, append, remove }: Props) {
  const { control, register, setValue } = useFormContext<CreateOrderInput>();
  const lines = useWatch({ control, name: "lines" });

  const selectItem = (index: number, item: ItemOption) => {
    setValue(`lines.${index}.partId`, item.id, { shouldValidate: true });
    setValue(`lines.${index}.partCode`, item.code);
    setValue(`lines.${index}.partName`, item.name);
    setValue(`lines.${index}.unit`, item.unit);
    setValue(`lines.${index}.unitPrice`, item.unitPrice);
  };

  const clearItem = (index: number) => {
    setValue(`lines.${index}.partId`, "", { shouldValidate: true });
    setValue(`lines.${index}.partCode`, "");
    setValue(`lines.${index}.partName`, "");
    setValue(`lines.${index}.unit`, "");
    setValue(`lines.${index}.unitPrice`, 0);
  };

  return (
    <div className="rounded-lg border border-border/40">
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

      <div className="overflow-x-auto">
        <div className="grid grid-cols-[minmax(12rem,1fr)_100px_110px_120px_140px_auto] items-center gap-3 border-y bg-muted/30 px-5 py-2 text-xs text-muted-foreground">
          <span className="px-1">부품</span>
          <span className="text-center">단위</span>
          <span className="text-center">수량</span>
          <span className="text-center">단가</span>
          <span className="text-center">금액</span>
          <span className="w-6" />
        </div>

        {fields.map((field, index) => {
          const line = lines?.[index];
          const amount = (Number(line?.qty) || 0) * (Number(line?.unitPrice) || 0);
          return (
            <div
              key={field.id}
              className="grid grid-cols-[minmax(12rem,1fr)_100px_110px_120px_140px_auto] items-start gap-3 border-b px-5 py-3"
            >
              <div>
                <ItemPicker
                  value={
                    line?.partId
                      ? {
                          id: line.partId,
                          code: line.partCode,
                          name: line.partName,
                          unit: line.unit,
                          unitPrice: line.unitPrice,
                          category: "",
                        }
                      : null
                  }
                  onSelect={(item) => selectItem(index, item)}
                  onClear={() => clearItem(index)}
                />
                {line?.partCode && (
                  <p className="mt-1 px-1 text-xs text-muted-foreground">{line.partCode}</p>
                )}
              </div>
              <span className="flex h-9 items-center justify-center text-sm text-muted-foreground">
                {line?.unit || "—"}
              </span>
              <Input
                type="number"
                min={1}
                className="text-center"
                {...register(`lines.${index}.qty`, { valueAsNumber: true })}
              />
              <Input
                type="number"
                min={0}
                className="text-center"
                {...register(`lines.${index}.unitPrice`, { valueAsNumber: true })}
              />
              <span className="flex h-9 items-center justify-center text-sm font-semibold">
                ₩{amount.toLocaleString("ko-KR")}
              </span>
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`라인 ${index + 1} 삭제`}
                className="flex h-9 items-center rounded-md px-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>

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
