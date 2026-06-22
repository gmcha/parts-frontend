import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";

// 부족 재고 보충 worklist용. 인벤토리 부족재고(부품/부족 기준)만 모은다.
// 이 브랜치엔 계약 개념이 없으므로 공급사는 발주 시 수동 선택한다.

export interface ReplenishRow {
  sku: string;
  itemName: string;
  warehouseCode: string;
  warehouseName: string;
  availableStock: number;
  safetyStock: number;
  status: "SHORTAGE" | "NONE";
  shortageQty: number; // 안전선까지 부족분
}

// inventory /stocks 응답(필요 필드만)
interface StockApiItem {
  sku: string;
  itemName: string;
  warehouseCode: string;
  warehouseName: string;
  availableStock: number;
  safetyStock: number;
  status: "NORMAL" | "SHORTAGE" | "NONE";
}
interface StockPageApiResponse {
  content: StockApiItem[];
  totalPages: number;
}

async function fetchStockByStatus(status: "SHORTAGE" | "NONE"): Promise<StockApiItem[]> {
  const SIZE = 100;
  const items: StockApiItem[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const { data } = await api.get<StockPageApiResponse>("/stocks", {
      params: { status, size: SIZE, page },
    });
    items.push(...data.content);
    totalPages = data.totalPages;
    page += 1;
  }
  return items;
}

async function fetchReplenishCandidates(): Promise<ReplenishRow[]> {
  const [none, shortage] = await Promise.all([
    fetchStockByStatus("NONE"),
    fetchStockByStatus("SHORTAGE"),
  ]);
  return [...none, ...shortage].map((s) => ({
    // 품절 먼저
    sku: s.sku,
    itemName: s.itemName,
    warehouseCode: s.warehouseCode,
    warehouseName: s.warehouseName,
    availableStock: s.availableStock,
    safetyStock: s.safetyStock,
    status: s.status === "NONE" ? "NONE" : "SHORTAGE",
    shortageQty: Math.max(1, s.safetyStock - s.availableStock),
  }));
}

export function useReplenishCandidates() {
  return useQuery({ queryKey: ["replenish-candidates"], queryFn: fetchReplenishCandidates });
}

// 버튼 표시용 — 발주 필요(부족+품절) 건수만 가볍게 조회(size=1로 totalElements만).
interface StockCountApiResponse {
  totalElements: number;
}
async function fetchReplenishNeededCount(): Promise<number> {
  const [shortage, none] = await Promise.all([
    api.get<StockCountApiResponse>("/stocks", {
      params: { status: "SHORTAGE", size: 1, page: 0 },
    }),
    api.get<StockCountApiResponse>("/stocks", { params: { status: "NONE", size: 1, page: 0 } }),
  ]);
  return shortage.data.totalElements + none.data.totalElements;
}

export function useReplenishNeededCount() {
  return useQuery({ queryKey: ["replenish-needed-count"], queryFn: fetchReplenishNeededCount });
}

// ── 공급사별 발주 묶음 생성 ──
export interface ReplenishOrderGroup {
  vendorCode: string;
  warehouseCode: string;
  lines: { sku: string; quantity: number }[];
}

// 도착 예정일 기본값 — 오늘+7일 (KST OffsetDateTime). 발주는 DRAFT로 생성.
function defaultArrival(): string {
  const ymd = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("sv-SE");
  return `${ymd}T00:00:00+09:00`;
}

async function createReplenishOrders(groups: ReplenishOrderGroup[]): Promise<number> {
  await Promise.all(
    groups.map((g) =>
      api.post("/purchase-orders", {
        vendorCode: g.vendorCode,
        targetWarehouseCode: g.warehouseCode,
        expectedArrival: defaultArrival(),
        confirm: false,
        lines: g.lines,
      }),
    ),
  );
  return groups.length;
}

export function useCreateReplenishOrders() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createReplenishOrders,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["replenish-candidates"] });
    },
  });
}
