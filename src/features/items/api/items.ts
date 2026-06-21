import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { subDays } from "date-fns";

import { api } from "@/lib/axios";

import type { ItemCategory, ItemDetail, ItemListItem, ItemStatus } from "../schemas/item";
import { itemDetailSchema, itemListItemSchema } from "../schemas/item";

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

// ───────── inventory(8083) 재고 집계 ─────────
// 백엔드 재고 행 (StockResponse) — 집계에 필요한 필드만. keyword는 sku/itemName containsIgnoreCase 검색
interface StockApiRow {
  sku: string;
  currentStock: number;
  status: "NORMAL" | "SHORTAGE";
}

interface StockApiResponse {
  content: StockApiRow[];
}

interface ItemStockSummary {
  totalStock: number | null;
  warehouseCount: number | null;
  shortageWarehouses: number | null;
}

// sku의 창고별 재고를 모아 총현재고/보유창고/부족창고 집계.
// 재고 서비스 장애 시에도 상세는 떠야 하므로 실패하면 null(=화면 "—")로 폴백.
async function fetchStockSummary(sku: string): Promise<ItemStockSummary> {
  try {
    const { data } = await api.get<StockApiResponse>("/stocks", {
      params: { keyword: sku, size: 100 },
    });
    const rows = data.content.filter((r) => r.sku === sku); // keyword가 부분일치라 정확 매칭
    return {
      totalStock: rows.reduce((sum, r) => sum + r.currentStock, 0),
      warehouseCount: rows.length,
      shortageWarehouses: rows.filter((r) => r.status === "SHORTAGE").length,
    };
  } catch {
    return { totalStock: null, warehouseCount: null, shortageWarehouses: null };
  }
}

// ───────── inventory(8083) 최근 30일 출고 "건수" ─────────
// 수량 합 집계 API 부재로 출고 "건수"로 대체 — report 응답의 totalElements만 쓴다.
// size=1로 받아도 totalElements엔 전체 건수가 담긴다(content 미사용). 실패 시 null(=화면 "—").
interface MovementReportApiResponse {
  totalElements: number;
}

async function fetchShipped30dCount(sku: string): Promise<number | null> {
  try {
    const now = new Date();
    const { data } = await api.get<MovementReportApiResponse>("/stock-movements/report", {
      params: {
        sku, // MovementSearchCondition.sku — 정확 매칭
        type: "OUTBOUND",
        from: subDays(now, 30).toISOString(), // OffsetDateTime
        to: now.toISOString(),
        size: 1,
      },
    });
    return data.totalElements;
  } catch {
    return null;
  }
}

// 백엔드 상세 응답 (ItemDetailResponse) — 목록 행 + 단가, 재고 집계는 별도(GET /api/stocks)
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
  // 상세(item) + 재고 집계(inventory) + 30일 출고 건수(inventory) 병렬 조회
  const [detailRes, stock, shipped30d] = await Promise.all([
    api.get<ItemDetailApiResponse>(`/items/${encodeURIComponent(sku)}`),
    fetchStockSummary(sku),
    fetchShipped30dCount(sku),
  ]);
  const data = detailRes.data;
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
    totalStock: stock.totalStock,
    warehouseCount: stock.warehouseCount,
    shortageWarehouses: stock.shortageWarehouses,
    shipped30d, // 최근 30일 출고 "건수"(수량 합 아님)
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

// PATCH /api/items/{sku}/state — 활성/비활성 토글 (status → active boolean)
async function setItemStatus({
  code,
  status,
}: {
  code: string;
  status: ItemStatus;
}): Promise<void> {
  await api.patch(`/items/${encodeURIComponent(code)}/state`, {
    active: status === "ACTIVE",
  });
}

export function useSetItemStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: setItemStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" }),
  });
}
