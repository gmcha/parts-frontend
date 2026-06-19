import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  CreateItemInput,
  ItemCategory,
  ItemDetail,
  ItemListItem,
  ItemStatus,
} from "../schemas/item";
import { itemDetailSchema } from "../schemas/item";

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

// 백엔드 정렬 옵션과 1:1 (등록일/수정일/코드)
export type ItemSort = "recentCreated" | "recentUpdated" | "code";

export const DEFAULT_ITEM_SORT: ItemSort = "recentCreated";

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
}

function toListItem(p: ItemDetail): ItemListItem {
  return {
    code: p.code,
    name: p.name,
    category: p.category,
    unit: p.unit,
    safetyStock: p.safetyStock,
    status: p.status,
    createdAt: p.createdAt,
  };
}

function sortItems(rows: ItemDetail[], sort: ItemSort): ItemDetail[] {
  const sorted = [...rows];
  if (sort === "code") {
    sorted.sort((a, b) => a.code.localeCompare(b.code));
  } else {
    const key = sort === "recentUpdated" ? "updatedAt" : "createdAt";
    sorted.sort((a, b) => b[key].localeCompare(a[key]));
  }
  return sorted;
}

async function fetchItems(params: ItemListParams): Promise<ItemListResult> {
  await wait();
  const keyword = params.keyword?.trim().toLowerCase() ?? "";

  let rows = MOCK_ITEMS.filter((p) => {
    if (
      keyword &&
      !p.name.toLowerCase().includes(keyword) &&
      !p.code.toLowerCase().includes(keyword)
    )
      return false;
    if (params.category && params.category !== "ALL" && p.category !== params.category)
      return false;
    if (params.status && params.status !== "ALL" && p.status !== params.status) return false;
    return true;
  });

  rows = sortItems(rows, params.sort ?? DEFAULT_ITEM_SORT);

  const total = rows.length;
  // 요청 page가 범위를 벗어나면 마지막 페이지로 보정(빈 결과 대신 유효한 슬라이스 반환)
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const safePage = Math.min(Math.max(1, params.page), totalPages);
  const start = (safePage - 1) * params.pageSize;
  const items = rows.slice(start, start + params.pageSize).map(toListItem);

  return { items, total };
}

async function fetchItemDetail(code: string): Promise<ItemDetail> {
  await wait();
  const found = MOCK_ITEMS.find((p) => p.code === code);
  if (!found) throw new Error(`부품을 찾을 수 없습니다: ${code}`);
  return itemDetailSchema.parse(found);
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
// 분류별 코드 프리픽스 (등록 시 코드 자동 생성용)
const CATEGORY_PREFIX: Record<ItemCategory, string> = {
  "엔진·오일": "EN",
  "엔진·흡배기": "IN",
  "엔진·점화": "SP",
  "엔진·냉각": "WP",
  "제동·마모/소모": "BR",
  "전장·전원": "EL",
  "현가·댐퍼": "SU",
  "램프·외장": "LT",
  "공조·컴프레서": "AC",
  "변속·오일/액": "TR",
};

function generateCode(category: ItemCategory): string {
  const prefix = `HMC-${CATEGORY_PREFIX[category]}-`;
  let code = "";
  do {
    const serial = String(Math.floor(Math.random() * 90_000) + 10_000);
    code = `${prefix}${serial}`;
  } while (MOCK_ITEMS.some((item) => item.code === code));
  return code;
}

const today = () => new Date().toISOString().slice(0, 10);

async function createItem(input: CreateItemInput): Promise<void> {
  await wait();
  MOCK_ITEMS.unshift({
    ...input,
    code: generateCode(input.category),
    status: "ACTIVE",
    createdAt: today(),
    updatedAt: today(),
    totalStock: 0,
    warehouseCount: 0,
    shortageWarehouses: 0,
    shipped30d: 0,
    unitPrice: 0,
  });
}

async function updateItem({
  code,
  input,
}: {
  code: string;
  input: CreateItemInput;
}): Promise<void> {
  await wait();
  const target = MOCK_ITEMS.find((p) => p.code === code);
  if (!target) throw new Error(`부품을 찾을 수 없습니다: ${code}`);
  Object.assign(target, input, { updatedAt: today() });
}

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

export function useCreateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" }),
  });
}

export function useUpdateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" }),
  });
}

export function useSetItemStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: setItemStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" }),
  });
}
