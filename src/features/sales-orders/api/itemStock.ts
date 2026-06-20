import { useQuery } from "@tanstack/react-query";

import type { StockLevel } from "../schemas/salesOrder";

// 발주 요청 라인에서 고르는 품목 1건. 품목 정보(item 8082) + 현재고/안전재고(inventory 8083)를
// 합친 모양. 실제 연동 시엔 두 서비스 응답을 조합해 만든다.
export interface ItemStockOption {
  id: string; // 품목 식별자 (라인 partId)
  code: string; // sku (라인 partCode)
  name: string;
  unit: string;
  category: string;
  currentStock: number; // 요청 지점의 현재고
  safetyStock: number; // 안전재고 기준
  stockLevel: StockLevel; // 현재고 상태 (인벤토리에서 산출)
}

// ───────── 임시 목업 카탈로그 (item·inventory 연동 전까지) ─────────
// 실제 연동 시엔 useItemStockOptions를 GET /api/items + GET /api/inventory 조합으로 교체.
const MOCK_ITEMS: ItemStockOption[] = [
  {
    id: "1",
    code: "HMC-EN-10042",
    name: "엔진오일 필터 2.0L gasoline",
    unit: "EA",
    category: "엔진",
    currentStock: 8,
    safetyStock: 30,
    stockLevel: "SHORTAGE",
  },
  {
    id: "2",
    code: "HMC-BR-20817",
    name: "브레이크 패드 세트 (전륜)",
    unit: "SET",
    category: "제동",
    currentStock: 12,
    safetyStock: 18,
    stockLevel: "LOW",
  },
  {
    id: "3",
    code: "HMC-EN-31531",
    name: "에어 클리너 카트리지",
    unit: "EA",
    category: "엔진",
    currentStock: 42,
    safetyStock: 75,
    stockLevel: "NORMAL",
  },
  {
    id: "4",
    code: "HMC-IG-30551",
    name: "스파크 플러그 (이리듐)",
    unit: "EA",
    category: "점화",
    currentStock: 4,
    safetyStock: 40,
    stockLevel: "SHORTAGE",
  },
  {
    id: "5",
    code: "HMC-AC-48229",
    name: '와이퍼 블레이드 24"',
    unit: "EA",
    category: "전장",
    currentStock: 28,
    safetyStock: 30,
    stockLevel: "NORMAL",
  },
  {
    id: "6",
    code: "HMC-SU-55012",
    name: "쇽업소버 (후륜)",
    unit: "EA",
    category: "현가",
    currentStock: 16,
    safetyStock: 24,
    stockLevel: "LOW",
  },
  {
    id: "7",
    code: "HMC-CL-61120",
    name: "냉각수 LLC 4L",
    unit: "EA",
    category: "냉각",
    currentStock: 90,
    safetyStock: 60,
    stockLevel: "NORMAL",
  },
  {
    id: "8",
    code: "HMC-BT-70233",
    name: "배터리 AGM 80Ah",
    unit: "EA",
    category: "전장",
    currentStock: 3,
    safetyStock: 20,
    stockLevel: "SHORTAGE",
  },
];

/** 전체 카탈로그 (목업) — reqNo 기반 더미 생성 등 내부용 */
export const MOCK_ITEM_CATALOG = MOCK_ITEMS;
// ──────────────────────────────────────────────────────────

// 품목 검색 — 입력이 비어있으면 전체를 보여준다(둘러보기).
export function useItemStockOptions(search: string) {
  return useQuery({
    queryKey: ["sales-item-stock", search],
    queryFn: async (): Promise<ItemStockOption[]> => {
      // ▼ 실제 연동 시: item 서비스 검색 결과 + inventory 현재고 조합으로 교체
      //   const { data } = await api.get("/items", { params: { active: true, search } })
      await new Promise((r) => setTimeout(r, 150));
      const kw = search.trim().toLowerCase();
      if (!kw) return MOCK_ITEMS;
      return MOCK_ITEMS.filter(
        (it) => it.name.toLowerCase().includes(kw) || it.code.toLowerCase().includes(kw),
      );
    },
    staleTime: 60 * 1000,
  });
}
