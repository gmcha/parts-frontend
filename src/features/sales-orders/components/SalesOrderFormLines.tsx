import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";

import type { ItemOption } from "../api/itemSearch";
import { fetchFormItem } from "../api/salesOrders";
import { type ShortageStock, useShortageStocks } from "../api/shortageStocks";
import type { SalesOrderInput } from "../schemas/salesOrder";
import { SalesItemPicker } from "./SalesItemPicker";
import { StockBadge } from "./StockBadge";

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

const COLS = "grid-cols-[minmax(12rem,1fr)_90px_110px_120px_120px_auto]";

// 출고창고 코드를 받아, 부품 선택 시 그 창고 기준 재고를 폼 BFF로 보강한다.
export function SalesOrderFormLines({ warehouseCode }: { warehouseCode: string }) {
  const { control, register, setValue, getValues } = useFormContext<SalesOrderInput>();
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const lines = useWatch({ control, name: "lines" });

  const { data: shortages = [], isLoading: shortageLoading } = useShortageStocks(warehouseCode);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const selectItem = async (index: number, item: ItemOption) => {
    // 1) 선택 즉시 기본 정보 채우기 (반응성)
    setValue(`lines.${index}.sku`, item.sku, { shouldValidate: true });
    setValue(`lines.${index}.name`, item.name);
    setValue(`lines.${index}.unit`, item.unit);
    setValue(`lines.${index}.currentStock`, null);
    setValue(`lines.${index}.safetyStock`, null);
    setValue(`lines.${index}.stockLevel`, null);
    // 2) 폼 BFF로 재고 보강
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

  // 부족 재고 추천 → 라인에 담기. 빈 라인을 모두 모아 순차 재사용하고, 소진되면 추가한다.
  const addShortages = async (picks: ShortageStock[]) => {
    const existing = new Set(
      getValues("lines")
        .map((l) => l.sku)
        .filter(Boolean),
    );
    const emptyQueue = getValues("lines")
      .map((l, i) => (l.sku ? -1 : i))
      .filter((i) => i >= 0);
    for (const p of picks) {
      if (existing.has(p.sku)) continue;
      if (getValues("lines").length >= MAX_LINES && emptyQueue.length === 0) break;
      existing.add(p.sku);
      let index: number;
      if (emptyQueue.length > 0) {
        index = emptyQueue.shift()!;
      } else {
        append({ ...EMPTY_LINE });
        index = getValues("lines").length - 1;
      }
      setValue(`lines.${index}.qty`, p.suggestQty);
      await selectItem(index, {
        id: p.sku,
        sku: p.sku,
        name: p.name,
        unit: "",
        category: "",
        unitPrice: 0,
      });
    }
    setPicked(new Set());
  };

  const toggle = (sku: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(sku)) next.delete(sku);
      else next.add(sku);
      return next;
    });

  const inFormSkus = new Set((lines ?? []).map((l) => l?.sku).filter(Boolean));
  const selectable = shortages.filter((s) => !inFormSkus.has(s.sku));
  const checkedCount = selectable.filter((s) => picked.has(s.sku)).length;

  return (
    <div className="flex flex-col gap-4">
      {warehouseCode && (shortageLoading || shortages.length > 0) && (
        <div className="rounded-lg border border-amber-300/50 bg-amber-50/40">
          <div className="flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-amber-900">부족 재고 빠른 담기</p>
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                {shortageLoading ? "조회 중…" : `${selectable.length}건`}
              </span>
            </div>
            {selectable.length > 0 && (
              <div className="flex items-center gap-3 text-sm">
                <button
                  type="button"
                  className="text-muted-foreground hover:underline"
                  onClick={() =>
                    setPicked(
                      checkedCount === selectable.length
                        ? new Set()
                        : new Set(selectable.map((s) => s.sku)),
                    )
                  }
                >
                  {checkedCount === selectable.length ? "선택 해제" : "전체 선택"}
                </button>
                <button
                  type="button"
                  disabled={checkedCount === 0}
                  className="font-medium text-primary hover:underline disabled:opacity-40"
                  onClick={() => addShortages(selectable.filter((s) => picked.has(s.sku)))}
                >
                  선택 담기 ({checkedCount})
                </button>
              </div>
            )}
          </div>
          {selectable.length > 0 && (
            <ul className="max-h-56 overflow-y-auto border-t border-amber-200/60">
              {selectable.map((s) => (
                <li
                  key={s.sku}
                  className="flex items-center gap-3 px-5 py-2 text-sm hover:bg-amber-100/30"
                >
                  <input
                    type="checkbox"
                    checked={picked.has(s.sku)}
                    onChange={() => toggle(s.sku)}
                    className="size-4 accent-primary"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{s.name}</span>{" "}
                    <span className="text-xs text-muted-foreground">{s.sku}</span>
                  </span>
                  <StockBadge level={s.level} />
                  <span className="w-32 text-right text-xs text-muted-foreground">
                    현재 {s.currentStock} / 안전 {s.safetyStock}
                  </span>
                  <span className="w-20 text-right text-xs">
                    권장 <span className="font-semibold text-primary">{s.suggestQty}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="rounded-lg border border-border/40">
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

        <div className="overflow-x-auto">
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
            const hasItem = Boolean(line?.sku);
            return (
              <div key={field.id} className={`grid ${COLS} items-start gap-3 border-b px-5 py-3`}>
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
                  {line?.sku && (
                    <p className="mt-1 px-1 text-xs text-muted-foreground">{line.sku}</p>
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
                  {hasItem && line!.currentStock != null ? (
                    <>
                      <span className="text-sm font-semibold">{line!.currentStock}</span>
                      {line!.stockLevel && <StockBadge level={line!.stockLevel} />}
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </div>
                <span className="flex h-9 items-center justify-center text-sm">
                  {hasItem && line!.safetyStock != null ? (
                    line!.safetyStock
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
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
    </div>
  );
}
