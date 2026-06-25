import { Plus, X } from "lucide-react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";

import type { ItemOption } from "../api/itemSearch";
import { fetchFormItem } from "../api/salesOrders";
import type { SalesOrderInput } from "../schemas/salesOrder";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { SalesItemPicker } from "./SalesItemPicker";

export const MAX_LINES = 50;

const EMPTY_LINE: SalesOrderInput["lines"][number] = {
  sku: "",
  name: "",
  unit: "",
  qty: 1,
  unitPrice: 0,
  currentStock: null,
  safetyStock: null,
  stockLevel: null,
};

const COLS = "grid-cols-[minmax(12rem,1fr)_80px_100px_120px_110px_auto]";

// 지점 출고 라인 — 부품 선택 + 내 지점 재고(현재 수량) 보강 + 요청 수량/상태(가용성).
// 현재 수량 ≥ 요청 수량이면 승인 가능, 아니면 재고 부족.
export function ShipmentFormLines({ warehouseCode }: { warehouseCode: string }) {
  const { control, register, setValue, getValues } = useFormContext<SalesOrderInput>();
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const lines = useWatch({ control, name: "lines" });

  const shortageCount = (lines ?? []).filter(
    (l) => l.sku && l.currentStock != null && l.currentStock < (Number(l.qty) || 0),
  ).length;

  const selectItem = async (index: number, item: ItemOption) => {
    // 1) 선택 즉시 기본 정보 채우기 (반응성)
    setValue(`lines.${index}.sku`, item.sku, { shouldValidate: true });
    setValue(`lines.${index}.name`, item.name);
    setValue(`lines.${index}.unit`, item.unit);
    setValue(`lines.${index}.currentStock`, null);
    setValue(`lines.${index}.safetyStock`, null);
    setValue(`lines.${index}.stockLevel`, null);
    // 2) 폼 BFF로 내 지점 재고 보강
    if (!warehouseCode) return;
    try {
      const r = await fetchFormItem(item.sku, warehouseCode);
      // 응답이 늦게 도착한 사이 라인이 바뀌었으면(재선택·삭제) 덮어쓰지 않는다.
      if (getValues(`lines.${index}.sku`) !== item.sku) return;
      setValue(`lines.${index}.name`, r.name);
      setValue(`lines.${index}.unit`, r.unit);
      setValue(`lines.${index}.currentStock`, r.currentStock);
      setValue(`lines.${index}.safetyStock`, r.safetyStock);
      setValue(`lines.${index}.stockLevel`, r.stockLevel);
    } catch {
      // 재고 조회 실패 시 기본 정보만 유지
    }
  };

  const clearItem = (index: number) => {
    setValue(`lines.${index}.sku`, "", { shouldValidate: true });
    setValue(`lines.${index}.name`, "");
    setValue(`lines.${index}.unit`, "");
    setValue(`lines.${index}.currentStock`, null);
    setValue(`lines.${index}.safetyStock`, null);
    setValue(`lines.${index}.stockLevel`, null);
  };

  return (
    <div className="rounded-lg border border-border/40">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">요청 품목</p>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {fields.length} 라인
          </span>
          {shortageCount > 0 && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
              {shortageCount}건 재고 부족
            </span>
          )}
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
        <div
          className={`grid ${COLS} items-center gap-3 border-y bg-muted/30 px-5 py-2 text-xs text-muted-foreground`}
        >
          <span className="px-1">부품</span>
          <span className="text-center">단위</span>
          <span className="text-center">현재 수량</span>
          <span className="text-center">요청 수량</span>
          <span className="text-center">상태</span>
          <span className="w-6" />
        </div>

        {fields.map((field, index) => {
          const line = lines?.[index];
          const hasItem = Boolean(line?.sku);
          const cur = line?.currentStock;
          const status =
            hasItem && cur != null
              ? cur >= (Number(line?.qty) || 0)
                ? "APPROVABLE"
                : "SHORTAGE"
              : undefined;
          return (
            <div
              key={field.id}
              className={`grid ${COLS} items-start gap-3 border-b px-5 py-3 ${
                status === "SHORTAGE" ? "bg-red-50/40" : ""
              }`}
            >
              <div>
                <SalesItemPicker
                  value={
                    hasItem
                      ? {
                          id: line!.sku,
                          sku: line!.sku,
                          name: line!.name,
                          unit: line!.unit,
                          category: "",
                          unitPrice: line!.unitPrice,
                        }
                      : null
                  }
                  onSelect={(item) => selectItem(index, item)}
                  onClear={() => clearItem(index)}
                />
                {line?.sku && <p className="mt-1 px-1 text-xs text-muted-foreground">{line.sku}</p>}
              </div>
              <span className="flex h-9 items-center justify-center text-sm text-muted-foreground">
                {line?.unit || "—"}
              </span>
              <span className="flex h-9 items-center justify-center text-sm font-medium">
                {hasItem && cur != null ? cur.toLocaleString("ko-KR") : "—"}
              </span>
              <Input
                type="number"
                min={1}
                className="text-center"
                {...register(`lines.${index}.qty`, { valueAsNumber: true })}
              />
              <span className="flex h-9 items-center justify-center">
                <AvailabilityBadge status={status} />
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
