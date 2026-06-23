import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

// 발주 제안용 부족 재고 1건 (inventory /stocks 응답에서 필요한 필드만)
export interface ShortageStock {
  sku: string;
  itemName: string;
  currentStock: number;
  availableStock: number;
  safetyStock: number;
  status: "SHORTAGE" | "NONE"; // 부족(안전재고 미만) / 품절
  shortageQty: number; // 안전선까지 부족분 = 안전재고 − 가용재고 (최소 1)
}

// inventory StockResponse (필요 필드만)
interface StockApiItem {
  sku: string;
  itemName: string;
  warehouseCode: string;
  currentStock: number;
  reserved: number;
  availableStock: number;
  safetyStock: number;
  status: "NORMAL" | "SHORTAGE" | "NONE";
}
interface StockPageApiResponse {
  content: StockApiItem[];
  totalPages: number;
}

// 한 상태(SHORTAGE|NONE) 재고를 전 페이지 순회로 모은다. warehouseId 주면 그 창고만, 없으면 전사.
async function fetchByStatus(
  status: "SHORTAGE" | "NONE",
  warehouseId?: number,
): Promise<StockApiItem[]> {
  const SIZE = 100;
  const items: StockApiItem[] = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages) {
    const { data } = await api.get<StockPageApiResponse>("/stocks", {
      params: { status, warehouseId, size: SIZE, page },
    });
    items.push(...data.content);
    totalPages = data.totalPages;
    page += 1;
  }
  return items;
}

const toShortage = (s: StockApiItem): ShortageStock => ({
  sku: s.sku,
  itemName: s.itemName,
  currentStock: s.currentStock,
  availableStock: s.availableStock,
  safetyStock: s.safetyStock,
  status: s.status === "NONE" ? "NONE" : "SHORTAGE",
  shortageQty: Math.max(1, s.safetyStock - s.availableStock),
});

/**
 * 입고 창고의 발주 제안 대상(안전재고 미만 + 품절) 조회.
 * 발주는 보통 채워넣는 거라 부족분 큰 순으로 정렬, 품절을 먼저 노출.
 */
export function useShortageStocks(warehouseId: number | undefined) {
  return useQuery({
    queryKey: ["po", "shortage-stocks", warehouseId],
    enabled: warehouseId !== undefined,
    queryFn: async (): Promise<ShortageStock[]> => {
      const [none, shortage] = await Promise.all([
        fetchByStatus("NONE", warehouseId),
        fetchByStatus("SHORTAGE", warehouseId),
      ]);
      return [
        ...none.map(toShortage).sort((a, b) => b.shortageQty - a.shortageQty),
        ...shortage.map(toShortage).sort((a, b) => b.shortageQty - a.shortageQty),
      ];
    },
  });
}

/**
 * 창고별 부족(안전재고 미만 + 품절) 종수 — 입고 창고 드롭다운의 경고 배지용.
 * warehouseCode → 부족 SKU 수. 전사 1회 조회 후 창고별로 집계(캐시).
 */
export function useWarehouseShortageCounts() {
  return useQuery({
    queryKey: ["po", "warehouse-shortage-counts"],
    staleTime: 60_000,
    queryFn: async (): Promise<Record<string, number>> => {
      const [none, shortage] = await Promise.all([
        fetchByStatus("NONE"),
        fetchByStatus("SHORTAGE"),
      ]);
      const counts: Record<string, number> = {};
      for (const s of [...none, ...shortage]) {
        counts[s.warehouseCode] = (counts[s.warehouseCode] ?? 0) + 1;
      }
      return counts;
    },
  });
}
