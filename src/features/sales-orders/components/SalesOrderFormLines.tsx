import { Plus, X } from "lucide-react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";

import type { ItemStockOption } from "../api/itemStock";
import type { SalesOrderInput } from "../schemas/salesOrder";
import { ItemStockPicker } from "./ItemStockPicker";
import { StockBadge } from "./StockBadge";

export const MAX_LINES = 30;

const EMPTY_LINE: SalesOrderInput["lines"][number] = {
  partId: "",
  partCode: "",
  partName: "",
  unit: "",
  qty: 1,
  currentStock: 0,
  safetyStock: 0,
  stockLevel: "NORMAL",
};

const COLS = "grid-cols-[1fr_90px_110px_120px_120px_auto]";

export function SalesOrderFormLines() {
  const { control, register, setValue } = useFormContext<SalesOrderInput>();
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const lines = useWatch({ control, name: "lines" });

  const selectItem = (index: number, item: ItemStockOption) => {
    setValue(`lines.${index}.partId`, item.id, { shouldValidate: true });
    setValue(`lines.${index}.partCode`, item.code);
    setValue(`lines.${index}.partName`, item.name);
    setValue(`lines.${index}.unit`, item.unit);
    setValue(`lines.${index}.currentStock`, item.currentStock);
    setValue(`lines.${index}.safetyStock`, item.safetyStock);
    setValue(`lines.${index}.stockLevel`, item.stockLevel);
  };

  const clearItem = (index: number) => {
    setValue(`lines.${index}.partId`, "", { shouldValidate: true });
    setValue(`lines.${index}.partCode`, "");
    setValue(`lines.${index}.partName`, "");
    setValue(`lines.${index}.unit`, "");
    setValue(`lines.${index}.currentStock`, 0);
    setValue(`lines.${index}.safetyStock`, 0);
    setValue(`lines.${index}.stockLevel`, "NORMAL");
  };

  return (
    <div className="rounded-xl border bg-card">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">요청 품목</p>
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

      <div
        className={`grid ${COLS} items-center gap-3 border-y bg-muted/30 px-5 py-2 text-xs text-muted-foreground`}
      >
        <span className="px-1">부품</span>
        <span className="text-center">단위</span>
        <span className="text-center">요청 수량</span>
        <span className="text-center">현재고</span>
        <span className="text-center">안전재고</span>
        <span className="w-6" />
      </div>

      {fields.map((field, index) => {
        const line = lines?.[index];
        const hasItem = Boolean(line?.partId);
        return (
          <div key={field.id} className={`grid ${COLS} items-start gap-3 border-b px-5 py-3`}>
            <div>
              <ItemStockPicker
                value={
                  hasItem
                    ? {
                        id: line!.partId,
                        code: line!.partCode,
                        name: line!.partName,
                        unit: line!.unit,
                        category: "",
                        currentStock: line!.currentStock,
                        safetyStock: line!.safetyStock,
                        stockLevel: line!.stockLevel,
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
            <div className="flex h-9 flex-col items-center justify-center leading-tight">
              {hasItem ? (
                <>
                  <span className="text-sm font-semibold">{line!.currentStock}</span>
                  <StockBadge level={line!.stockLevel} />
                </>
              ) : (
                <span className="text-sm text-muted-foreground">—</span>
              )}
            </div>
            <span className="flex h-9 items-center justify-center text-sm">
              {hasItem ? line!.safetyStock : <span className="text-muted-foreground">—</span>}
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
