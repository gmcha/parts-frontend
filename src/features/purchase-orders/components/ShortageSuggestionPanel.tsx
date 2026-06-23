import { AlertTriangle, Check, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

import { type ShortageStock, useShortageStocks } from "../api/shortageStocks";

interface Props {
  warehouseId: number | undefined;
  addedCodes: string[]; // 이미 발주 라인에 담긴 partCode → '담기' 비활성
  onAdd: (item: ShortageStock) => void;
  onAddAll: (items: ShortageStock[]) => void;
}

// 입고 창고를 고르면 그 아래 나타나는 "부족 재고 제안" 패널 (보조 — 무시 가능, 강제 아님)
export function ShortageSuggestionPanel({ warehouseId, addedCodes, onAdd, onAddAll }: Props) {
  const { data: items, isLoading } = useShortageStocks(warehouseId);

  if (warehouseId === undefined) return null; // 창고 선택 전엔 미표시

  const addable = (items ?? []).filter((it) => !addedCodes.includes(it.sku));

  return (
    <div className="overflow-hidden rounded-lg border border-amber-300/60">
      <div className="flex items-center justify-between bg-amber-50 px-4 py-2.5">
        <span className="flex items-center gap-1.5 text-sm font-medium text-amber-800">
          <AlertTriangle className="size-4" />이 창고 부족 재고 제안
          {items && items.length > 0 && <span>· {items.length}종</span>}
        </span>
        <span className="text-xs text-amber-700">선택 · 무시 가능</span>
      </div>

      {isLoading ? (
        <div className="p-6 text-center text-sm text-muted-foreground">부족 재고 확인 중…</div>
      ) : !items || items.length === 0 ? (
        <div className="p-6 text-center text-sm text-muted-foreground">
          이 창고에 안전재고 미만 부품이 없어요.
        </div>
      ) : (
        <>
          <div className="divide-y divide-border/40">
            {items.map((it) => {
              const added = addedCodes.includes(it.sku);
              const isNone = it.status === "NONE";
              return (
                <div key={it.sku} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-sm">
                      <span className="truncate">{it.itemName}</span>
                      {isNone && (
                        <span className="shrink-0 rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-600">
                          품절
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{it.sku}</div>
                  </div>
                  <div className="whitespace-nowrap text-sm text-muted-foreground">
                    가용{" "}
                    <span className={`font-medium ${isNone ? "text-red-600" : "text-foreground"}`}>
                      {it.availableStock}
                    </span>{" "}
                    / 안전 {it.safetyStock}
                  </div>
                  <div
                    className={`w-14 text-right text-sm font-semibold ${isNone ? "text-red-600" : "text-amber-600"}`}
                  >
                    −{it.shortageQty}
                  </div>
                  {added ? (
                    <span className="flex items-center gap-1 px-2 text-xs text-emerald-600">
                      <Check className="size-3.5" />
                      담김
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onAdd(it)}
                      className="h-7"
                    >
                      담기
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-border/40 bg-muted/30 px-4 py-2.5">
            <span className="text-xs text-muted-foreground">
              무시하고 아래에서 직접 담아도 됩니다
            </span>
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              disabled={addable.length === 0}
              onClick={() => onAddAll(addable)}
            >
              <Plus className="size-4" />
              부족분 전체 담기
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
