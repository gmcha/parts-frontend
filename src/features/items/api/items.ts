import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { ItemCategory, ItemDetail, ItemListItem, ItemStatus } from "../schemas/item";
import { itemDetailSchema, itemListItemSchema } from "../schemas/item";

// ───────── 임시 목업 데이터 (백엔드 GET /api/items 연동 전까지 유지) ─────────
// NOTE: 백엔드 연동 시 이 블록과 아래 in-memory 뮤테이션을 axios 호출로 교체한다.
const MOCK_ITEMS: ItemDetail[] = [
  {
    code: "ENG-OIL-5W30-1L",
    name: "엔진오일 5W-30 1L",
    category: "엔진·오일",
    unit: "EA",
    safetyStock: 50,
    status: "ACTIVE",
    createdAt: "2023-04-12",
    updatedAt: "2026-05-21",
    totalStock: 1_040,
    warehouseCount: 6,
    shortageWarehouses: 4,
    shipped30d: 342,
    unitPrice: 8_400,
  },
  {
    code: "HMC-EN-00214",
    name: "엔진오일 필터 (2.0L gasoline)",
    category: "엔진·오일",
    unit: "EA",
    safetyStock: 120,
    status: "ACTIVE",
    createdAt: "2023-04-12",
    updatedAt: "2026-05-18",
    totalStock: 860,
    warehouseCount: 5,
    shortageWarehouses: 1,
    shipped30d: 210,
    unitPrice: 6_200,
  },
  {
    code: "HMC-BR-01102",
    name: "브레이크 패드 세트 (전륜)",
    category: "제동·마모/소모",
    unit: "SET",
    safetyStock: 300,
    status: "ACTIVE",
    createdAt: "2026-05-19",
    updatedAt: "2026-05-19",
    totalStock: 540,
    warehouseCount: 4,
    shortageWarehouses: 2,
    shipped30d: 188,
    unitPrice: 42_000,
  },
  {
    code: "HMC-EL-04401",
    name: "배터리 12V 80Ah",
    category: "전장·전원",
    unit: "EA",
    safetyStock: 40,
    status: "ACTIVE",
    createdAt: "2026-05-17",
    updatedAt: "2026-05-17",
    totalStock: 96,
    warehouseCount: 3,
    shortageWarehouses: 0,
    shipped30d: 41,
    unitPrice: 138_000,
  },
  {
    code: "HMC-SU-00937",
    name: "쇼크옵서버 (후륜, R/H)",
    category: "현가·댐퍼",
    unit: "EA",
    safetyStock: 60,
    status: "ACTIVE",
    createdAt: "2023-08-22",
    updatedAt: "2026-04-30",
    totalStock: 148,
    warehouseCount: 4,
    shortageWarehouses: 1,
    shipped30d: 33,
    unitPrice: 58_500,
  },
  {
    code: "HMC-IN-02216",
    name: "인테이크 매니폴드 가스켓",
    category: "엔진·흡배기",
    unit: "EA",
    safetyStock: 50,
    status: "ACTIVE",
    createdAt: "2024-05-30",
    updatedAt: "2026-03-11",
    totalStock: 72,
    warehouseCount: 2,
    shortageWarehouses: 0,
    shipped30d: 18,
    unitPrice: 9_800,
  },
  {
    code: "HMC-LT-00088",
    name: "헤드램프 어셈블리 LH",
    category: "램프·외장",
    unit: "EA",
    safetyStock: 80,
    status: "ACTIVE",
    createdAt: "2022-03-14",
    updatedAt: "2026-02-02",
    totalStock: 210,
    warehouseCount: 5,
    shortageWarehouses: 3,
    shipped30d: 64,
    unitPrice: 187_000,
  },
  {
    code: "HMC-AC-83348",
    name: "에어컨 컴프레서 클러치",
    category: "공조·컴프레서",
    unit: "EA",
    safetyStock: 90,
    status: "ACTIVE",
    createdAt: "2023-12-01",
    updatedAt: "2026-01-19",
    totalStock: 130,
    warehouseCount: 3,
    shortageWarehouses: 1,
    shipped30d: 27,
    unitPrice: 96_400,
  },
  {
    code: "HMC-TR-00501",
    name: "트랜스미션 오일 ATF SP-IV",
    category: "변속·오일/액",
    unit: "L",
    safetyStock: 25,
    status: "ACTIVE",
    createdAt: "2025-01-19",
    updatedAt: "2025-12-08",
    totalStock: 410,
    warehouseCount: 4,
    shortageWarehouses: 0,
    shipped30d: 96,
    unitPrice: 7_300,
  },
  {
    code: "HMC-SP-00673",
    name: "스파크 플러그 (이리듐)",
    category: "엔진·점화",
    unit: "EA",
    safetyStock: 600,
    status: "ACTIVE",
    createdAt: "2022-09-05",
    updatedAt: "2025-11-14",
    totalStock: 2_240,
    warehouseCount: 6,
    shortageWarehouses: 2,
    shipped30d: 512,
    unitPrice: 12_500,
  },
  {
    code: "HMC-WP-00229",
    name: "워터 펌프 어셈블리 (구형)",
    category: "엔진·냉각",
    unit: "EA",
    safetyStock: 45,
    status: "INACTIVE",
    createdAt: "2021-06-30",
    updatedAt: "2025-09-01",
    totalStock: 12,
    warehouseCount: 1,
    shortageWarehouses: 1,
    shipped30d: 2,
    unitPrice: 64_900,
  },
  {
    code: "HMC-BR-01380",
    name: "브레이크 디스크 로터 (후륜)",
    category: "제동·마모/소모",
    unit: "EA",
    safetyStock: 150,
    status: "ACTIVE",
    createdAt: "2024-11-02",
    updatedAt: "2025-08-22",
    totalStock: 318,
    warehouseCount: 4,
    shortageWarehouses: 0,
    shipped30d: 71,
    unitPrice: 33_700,
  },
];
// 가짜 네트워크 지연(목업이 즉시 끝나 로딩 UI가 안 보이는 것 방지)
const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
// ───────────────────────────────────────────────────────────────────────

// UI 정렬 옵션 (recentUpdated는 백엔드 updatedAt 미노출로 제거). 백엔드 매핑은 SORT_BY 참조.
export type ItemSort = "recentCreated" | "code";

export interface ItemListParams {
  keyword?: string;
  category?: ItemCategory | "ALL";
  status?: ItemStatus | "ALL";
  sort?: ItemSort;
  page: number;
  pageSize: number;
}

export interface ItemListResult {
  items: ItemListItem[];
  total: number;
  totalPages: number;
}

// 백엔드 목록 행 (ItemListResponse)
interface ItemListApiRow {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  safetyStock: number;
  unitPrice: number;
  active: boolean;
  createdAt: string; // OffsetDateTime
}

// 백엔드 목록 응답 (PageResponseItemListResponse)
interface ItemListApiResponse {
  content: ItemListApiRow[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// 상태 필터(ALL/ACTIVE/INACTIVE) → 백엔드 active 파라미터(true/false/미전송)
function toActiveParam(status?: ItemStatus | "ALL"): boolean | undefined {
  if (status === "ACTIVE") return true;
  if (status === "INACTIVE") return false;
  return undefined;
}

// OffsetDateTime("2026-05-20T14:32:00+09:00") → "2026-05-20"
const toDate = (v: string): string => v.slice(0, 10);

// 백엔드 목록 행 → 화면이 쓰는 ItemListItem (sku→code, active→status)
function toListItem(row: ItemListApiRow): ItemListItem {
  return itemListItemSchema.parse({
    code: row.sku,
    name: row.name,
    category: row.category,
    unit: row.unit,
    safetyStock: row.safetyStock,
    status: row.active ? "ACTIVE" : "INACTIVE",
    createdAt: toDate(row.createdAt),
  });
}

// UI 정렬 → 백엔드 ItemSortType enum 값 (sku: 코드 ASC, createdAt: 등록일 DESC)
const SORT_BY: Record<ItemSort, string> = {
  recentCreated: "createdAt",
  code: "sku",
};

async function fetchItems(params: ItemListParams): Promise<ItemListResult> {
  const { data } = await api.get<ItemListApiResponse>("/items", {
    params: {
      search: params.keyword?.trim() || undefined,
      category: params.category && params.category !== "ALL" ? params.category : undefined,
      active: toActiveParam(params.status),
      sortBy: SORT_BY[params.sort ?? "recentCreated"],
      page: params.page - 1, // 프론트 1-base → 백엔드 0-base
    },
  });

  return {
    items: data.content.map(toListItem),
    total: data.totalElements,
    totalPages: data.totalPages,
  };
}

// 백엔드 상세 응답 (ItemDetailResponse) — 목록 행 + 단가, 재고 집계는 미제공
interface ItemDetailApiResponse {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  safetyStock: number;
  unitPrice: number;
  active: boolean;
  createdAt: string; // OffsetDateTime
}

async function fetchItemDetail(sku: string): Promise<ItemDetail> {
  const { data } = await api.get<ItemDetailApiResponse>(`/items/${encodeURIComponent(sku)}`);
  return itemDetailSchema.parse({
    code: data.sku,
    name: data.name,
    category: data.category,
    unit: data.unit,
    safetyStock: data.safetyStock,
    status: data.active ? "ACTIVE" : "INACTIVE",
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.createdAt), // 백엔드 미제공 — createdAt로 대체(화면 미표시)
    unitPrice: data.unitPrice,
    // 재고 집계는 inventory 연동 전까지 placeholder
    totalStock: null,
    warehouseCount: null,
    shortageWarehouses: null,
    shipped30d: null,
  });
}

export function useItems(params: ItemListParams) {
  return useQuery({
    queryKey: ["items", params],
    queryFn: () => fetchItems(params),
    placeholderData: keepPreviousData,
  });
}

export function useItem(code: string) {
  return useQuery({
    queryKey: ["items", "detail", code],
    queryFn: () => fetchItemDetail(code),
    enabled: Boolean(code),
  });
}

// ───────── in-memory 뮤테이션 (목업) — 백엔드 연동 시 axios 호출로 교체 ─────────
const today = () => new Date().toISOString().slice(0, 10);

async function setItemStatus({
  code,
  status,
}: {
  code: string;
  status: ItemStatus;
}): Promise<void> {
  await wait();
  const target = MOCK_ITEMS.find((p) => p.code === code);
  if (!target) throw new Error(`부품을 찾을 수 없습니다: ${code}`);
  target.status = status;
  target.updatedAt = today();
}

export function useSetItemStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: setItemStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" }),
  });
}
