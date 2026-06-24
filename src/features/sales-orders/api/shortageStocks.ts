import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/axios";

import type { StockLevel } from "../schemas/salesOrder";

/**
 * 주문 등록용 부족 재고 추천 — 내 창고(fromWarehouseCode)의 부족·품절 SKU를 모아준다.
 * Sales쪽 전용 BFF가 없어 inventory(/warehouses/options, /stocks)를 직접 조회한다.
 * /stocks는 warehouseId(number)만 받으므로 options에서 code→id를 먼저 매핑한다.
 */
export interface ShortageStock {
  sku: string;
  name: string;
  currentStock: number;
  safetyStock: number;
  level: Extract<StockLevel, "SHORTAGE" | "NONE">;
  suggestQty: number; // 안전재고까지 채우는 보충 권장 수량 (최소 1)
}

const warehouseOptionsSchema = z.object({
  content: z.array(z.object({ id: z.number(), code: z.string() })),
});

const stockPageSchema = z.object({
  content: z.array(
    z.object({
      sku: z.string(),
      itemName: z.string(),
      currentStock: z.number(),
      safetyStock: z.number(),
      status: z.enum(["NORMAL", "SHORTAGE", "NONE"]),
    }),
  ),
});

async function fetchShortageStocks(warehouseCode: string): Promise<ShortageStock[]> {
  // 지점 본인 창고 기준 → BRANCH_INBOUND 목록에서 code→id 매핑.
  // (OUTBOUND는 본사 출고 창고라 지점 창고가 없어 빈 결과가 됐었음)
  const { data: whData } = await api.get("/warehouses/options", {
    params: { operation: "BRANCH_INBOUND" },
  });
  const warehouseId = warehouseOptionsSchema
    .parse(whData)
    .content.find((w) => w.code === warehouseCode)?.id;
  if (warehouseId == null) return [];

  const { data } = await api.get("/stocks", {
    params: { warehouseId, sort: "currentStock,asc", size: 100 },
  });
  return (
    stockPageSchema
      .parse(data)
      .content.filter((s): s is typeof s & { status: "SHORTAGE" | "NONE" } => s.status !== "NORMAL")
      .map((s) => ({
        sku: s.sku,
        name: s.itemName,
        currentStock: s.currentStock,
        safetyStock: s.safetyStock,
        level: s.status,
        suggestQty: Math.max(s.safetyStock - s.currentStock, 1),
      }))
      // 품절(NONE) 먼저, 그 다음 부족(SHORTAGE)
      .sort((a, b) => (a.level === b.level ? 0 : a.level === "NONE" ? -1 : 1))
  );
}

export function useShortageStocks(warehouseCode: string | undefined) {
  return useQuery({
    queryKey: ["sales-orders", "shortage-stocks", warehouseCode],
    enabled: Boolean(warehouseCode),
    queryFn: () => fetchShortageStocks(warehouseCode as string),
    staleTime: 60 * 1000,
  });
}
