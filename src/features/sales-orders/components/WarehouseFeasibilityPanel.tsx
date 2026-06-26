import { useMemo, useState } from "react";

import { useAvailabilities, type WarehouseOption } from "../api/salesOrders";
import type { SalesOrderLineInput } from "../schemas/salesOrder";
import { ApprovalLines } from "./ApprovalLines";
import { type ShortageLine, ShortagePurchaseDialog } from "./ShortagePurchaseDialog";

interface Props {
  soNumber: string;
  lines: SalesOrderLineInput[];
  warehouses: WarehouseOption[];
  selected: string;
  onSelect: (code: string) => void;
}

// 본사 창고별 가용성 — 왼쪽 창고 리스트(창고마다 전체 품목 충족 여부, 총합 요약만),
// 창고 선택 시 오른쪽에 품목별 상세 가용성 섹션이 펼쳐진다.
export function WarehouseFeasibilityPanel({
  soNumber,
  lines,
  warehouses,
  selected,
  onSelect,
}: Props) {
  const codes = warehouses.map((w) => w.code);
  const results = useAvailabilities(soNumber, codes);
  const byCode = Object.fromEntries(warehouses.map((w, i) => [w.code, results[i]]));

  const selectedResult = selected ? byCode[selected]?.data : undefined;
  const selectedWarehouse = warehouses.find((w) => w.code === selected);

  const [purchaseOpen, setPurchaseOpen] = useState(false);

  // 선택 창고에서 부족(SHORTAGE)인 라인만 발주 후보로 추린다(요청 정보와 조인).
  const shortageLines = useMemo<ShortageLine[]>(() => {
    if (!selectedResult) return [];
    const out: ShortageLine[] = [];
    for (const line of lines) {
      const av = selectedResult.bySku[line.sku];
      if (!av || av.availability !== "SHORTAGE") continue;
      out.push({
        sku: line.sku,
        name: line.name || line.sku,
        unit: line.unit,
        requestedQty: av.requestedQuantity,
        shortageQty: av.shortageQuantity,
        availableStock: av.availableStock,
      });
    }
    return out;
  }, [selectedResult, lines]);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium">본사 창고별 가용성</p>

      {/* 좌: 창고 리스트 / 우: 선택 상세. 헤딩 밖에 둬 첫 카드와 우측 카드 상단이 맞는다. */}
      <div className="grid items-stretch gap-4 lg:grid-cols-[24rem_1fr]">
        {/* 왼쪽: 본사 창고 리스트 */}
        <div className="flex w-full flex-col gap-2">
          {warehouses.length === 0 && (
            <p className="text-sm text-muted-foreground">출고 가능한 본사 창고가 없습니다.</p>
          )}
          {warehouses.map((w) => {
            const r = byCode[w.code];
            const av = r?.data;
            const shortLines = av?.summary.shortageLineCount ?? 0;
            const okCount = av ? lines.length - shortLines : undefined;
            const active = selected === w.code;
            return (
              <button
                key={w.code}
                type="button"
                onClick={() => onSelect(w.code)}
                className={`rounded-lg border p-4 text-left transition ${
                  active
                    ? "border-primary ring-1 ring-primary"
                    : "border-zinc-300 hover:border-primary/60 dark:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{w.name}</p>
                    <p className="text-xs text-muted-foreground">{w.code}</p>
                  </div>
                  {r?.isLoading ? (
                    <span className="text-xs text-muted-foreground">확인 중…</span>
                  ) : (
                    <FeasBadge approvable={av?.summary.approvable} />
                  )}
                </div>

                {av && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    품목 <span className="font-medium text-foreground">{okCount}</span>/
                    {lines.length} 충족
                    {shortLines > 0 && (
                      <>
                        {" "}
                        · 부족 <span className="font-medium text-red-600">{shortLines}건</span>
                      </>
                    )}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* 오른쪽: 선택 창고 상세 — 미선택이면 안내, 선택 시 슬라이드 인 */}
        <div className="min-w-0">
          {selected ? (
            <div
              key={selected}
              className="h-full duration-300 animate-in fade-in slide-in-from-left-4"
            >
              <ApprovalLines
                lines={lines}
                availabilityBySku={selectedResult?.bySku ?? {}}
                shortageLineCount={selectedResult?.summary.shortageLineCount}
                onPurchaseShortage={() => setPurchaseOpen(true)}
              />
            </div>
          ) : (
            <div className="flex h-full min-h-44 items-center justify-center rounded-lg border border-dashed border-zinc-300 px-6 text-center text-sm text-muted-foreground dark:border-zinc-700">
              왼쪽에서 본사 창고를 선택하면
              <br />
              품목별 상세 가용성이 표시됩니다.
            </div>
          )}
        </div>
      </div>

      {purchaseOpen && selectedWarehouse && (
        <ShortagePurchaseDialog
          onClose={() => setPurchaseOpen(false)}
          soNumber={soNumber}
          warehouseCode={selectedWarehouse.code}
          warehouseName={selectedWarehouse.name}
          shortageLines={shortageLines}
        />
      )}
    </div>
  );
}

function FeasBadge({ approvable }: { approvable?: boolean }) {
  if (approvable === undefined) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  return approvable ? (
    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
      전체 가능
    </span>
  ) : (
    <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">부족</span>
  );
}
