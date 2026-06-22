import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { Movement } from "../schemas/movement";
import { movementSchema } from "../schemas/movement";
import type { StockListItem, StockStatus, StockStatusCount } from "../schemas/stock";
import { stockListItemSchema, stockStatusCountSchema } from "../schemas/stock";

// 정렬 옵션 → 백엔드 pageable sort 파라미터 (Stock 엔티티 필드 기준)
export type StockSort = "itemName" | "currentStock" | "safetyStock";

const SORT_PARAM: Record<StockSort, string> = {
  itemName: "itemName,asc", // 부품명순(기본)
  currentStock: "currentStock,asc", // 현재고 적은순
  safetyStock: "safetyStock,desc", // 안전재고 많은순
};

export interface StockListParams {
  warehouseId?: number;
  status?: StockStatus | "ALL";
  keyword?: string;
  sort: StockSort;
  page: number;
  pageSize: number;
}

export interface StockListResult {
  items: StockListItem[];
  total: number;
}

// 백엔드 목록 응답 (StockPageResponse)
interface StockPageApiResponse {
  content: unknown[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

interface MovementPageApiResponse {
  content: unknown[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

const daysAgoIso = (days: number): string => new Date(Date.now() - days * 86_400_000).toISOString();

// GET /api/stocks — condition은 flat 바인딩(warehouseId/status/keyword), page 1-base→0-base
async function fetchStockList(params: StockListParams): Promise<StockListResult> {
  const { data } = await api.get<StockPageApiResponse>("/stocks", {
    params: {
      warehouseId: params.warehouseId,
      status: params.status && params.status !== "ALL" ? params.status : undefined,
      keyword: params.keyword?.trim() || undefined,
      sort: SORT_PARAM[params.sort],
      page: params.page - 1,
      size: params.pageSize,
    },
  });
  return {
    items: data.content.map((it) => stockListItemSchema.parse(it)),
    total: data.totalElements,
  };
}

// GET /api/stocks/counts — 재고 상태 집계. warehouseCode 주면 그 창고만, 없으면 전사.
async function fetchStockCounts(warehouseCode?: string): Promise<StockStatusCount> {
  const { data } = await api.get<StockStatusCount>("/stocks/counts", {
    params: { warehouseCode },
  });
  return stockStatusCountSchema.parse(data);
}

// 최근 7일 조정(ADJUST) 건수 — 전용 API 없이 report의 totalElements로 산출 (docs B2)
async function fetchRecentAdjustCount(): Promise<number> {
  const { data } = await api.get<MovementPageApiResponse>("/stock-movements/report", {
    params: { type: "ADJUST", from: daysAgoIso(7), size: 1 },
  });
  return data.totalElements;
}

// 특정 sku의 전 창고 재고 행 (상세 패널: 창고별 바 + 총계 계산). keyword 검색 후 sku 정확매칭만.
async function fetchStocksBySku(sku: string): Promise<StockListItem[]> {
  const { data } = await api.get<StockPageApiResponse>("/stocks", {
    params: { keyword: sku, size: 100 },
  });
  return data.content.map((it) => stockListItemSchema.parse(it)).filter((s) => s.sku === sku);
}

// 특정 sku의 최근 이동 (상세 패널). report는 createdAt desc 기본 정렬.
async function fetchRecentMovementsBySku(sku: string): Promise<Movement[]> {
  const { data } = await api.get<MovementPageApiResponse>("/stock-movements/report", {
    params: { sku, size: 7 },
  });
  return data.content.map((it) => movementSchema.parse(it));
}

export function useStockList(params: StockListParams, enabled = true) {
  return useQuery({
    queryKey: ["stocks", "list", params],
    queryFn: () => fetchStockList(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

// warehouseCode 주면 그 창고 집계(창고 상세), 없으면 전사(재고 조회 상단 카드)
export function useStockCounts(warehouseCode?: string) {
  return useQuery({
    queryKey: ["stocks", "counts", warehouseCode ?? null],
    queryFn: () => fetchStockCounts(warehouseCode),
  });
}

export function useRecentAdjustCount() {
  return useQuery({ queryKey: ["stocks", "recent-adjust-count"], queryFn: fetchRecentAdjustCount });
}

export function useStocksBySku(sku: string | null) {
  return useQuery({
    queryKey: ["stocks", "by-sku", sku],
    queryFn: () => fetchStocksBySku(sku!),
    enabled: Boolean(sku),
  });
}

export function useRecentMovementsBySku(sku: string | null) {
  return useQuery({
    queryKey: ["stocks", "recent-movements", sku],
    queryFn: () => fetchRecentMovementsBySku(sku!),
    enabled: Boolean(sku),
  });
}
