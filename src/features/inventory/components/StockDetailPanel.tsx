import { useState } from "react";

import { Button } from "@/components/ui/button";

import { useRecentMovementsBySku, useStocksBySku } from "../api/stocks";
import type { Movement } from "../schemas/movement";
import { movementGroupOf } from "../schemas/movement";
import type { StockListItem } from "../schemas/stock";
import { AdjustStockDialog } from "./AdjustStockDialog";

// 이동 그룹별 색 (입고=초록, 출고=빨강, 조정/기초=회색)
const GROUP_CLASS: Record<string, string> = {
  입고: "text-emerald-600",
  출고: "text-red-600",
  조정: "text-slate-500",
  기초: "text-slate-500",
};

function WarehouseBar({ stock }: { stock: StockListItem }) {
  const ratio = stock.safetyStock > 0 ? Math.min(1, stock.currentStock / stock.safetyStock) : 1;
  const barColor =
    stock.status === "NONE"
      ? "bg-red-400"
      : stock.status === "SHORTAGE"
        ? "bg-amber-400"
        : "bg-emerald-400";
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 truncate text-sm text-muted-foreground">
        {stock.warehouseName}
      </span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <div className={`h-full ${barColor}`} style={{ width: `${ratio * 100}%` }} />
      </div>
      <span className="w-16 shrink-0 text-right text-sm">
        <span className="font-semibold">{stock.currentStock}</span>
        <span className="text-muted-foreground"> / {stock.safetyStock}</span>
      </span>
    </div>
  );
}

function MovementRow({ m }: { m: Movement }) {
  const group = movementGroupOf(m.type);
  const sign = m.quantityChange > 0 ? "+" : "";
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{m.createdAt.slice(5, 16).replace("T", " ")}</span>
      <span className={`font-medium ${GROUP_CLASS[group] ?? ""}`}>{group}</span>
      <span
        className={`font-semibold ${m.quantityChange < 0 ? "text-red-600" : "text-emerald-600"}`}
      >
        {sign}
        {m.quantityChange}
      </span>
      <span className="w-16 truncate text-right text-muted-foreground">{m.warehouseName}</span>
    </div>
  );
}

export function StockDetailPanel({ selected }: { selected: StockListItem | null }) {
  const [adjustOpen, setAdjustOpen] = useState(false);
  const { data: rows } = useStocksBySku(selected?.sku ?? null);
  const { data: movements } = useRecentMovementsBySku(selected?.sku ?? null);

  if (!selected) {
    return (
      <div className="flex h-full min-h-64 items-center justify-center rounded-lg border border-border/40 p-6 text-sm text-muted-foreground">
        부품을 선택하면 상세 재고가 표시됩니다.
      </div>
    );
  }

  const totalStock = rows?.reduce((s, r) => s + r.currentStock, 0);
  const totalSafety = rows?.reduce((s, r) => s + r.safetyStock, 0);

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border/40 p-5">
      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground">SELECTED ITEM</p>
        <h2 className="mt-1 text-xl font-bold">{selected.itemName}</h2>
        <p className="text-xs text-muted-foreground">
          {selected.sku}
          {selected.location ? ` · ${selected.location}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-muted/40 p-4">
          <p className="text-xs text-muted-foreground">총 현재고</p>
          <p className="mt-1 text-2xl font-bold">{totalStock ?? "—"}</p>
        </div>
        <div className="rounded-lg bg-muted/40 p-4">
          <p className="text-xs text-muted-foreground">총 안전재고</p>
          <p className="mt-1 text-2xl font-bold">{totalSafety ?? "—"}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium">창고별 재고</p>
        {rows && rows.length > 0 ? (
          rows.map((r) => <WarehouseBar key={r.id} stock={r} />)
        ) : (
          <p className="text-sm text-muted-foreground">표시할 창고 재고가 없습니다.</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">최근 이동</p>
        {movements && movements.length > 0 ? (
          movements.map((m) => <MovementRow key={m.id} m={m} />)
        ) : (
          <p className="text-sm text-muted-foreground">최근 이동 내역이 없습니다.</p>
        )}
      </div>

      <Button className="mt-1" onClick={() => setAdjustOpen(true)}>
        재고 조정
      </Button>

      <AdjustStockDialog stock={selected} open={adjustOpen} onOpenChange={setAdjustOpen} />
    </div>
  );
}
