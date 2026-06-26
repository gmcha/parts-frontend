import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { parseRows } from "@/lib/zodList";

import type { Movement } from "../schemas/movement";
import { movementSchema } from "../schemas/movement";
import type { StockListItem, StockStatus, StockStatusCount } from "../schemas/stock";
import { stockListItemSchema, stockStatusCountSchema } from "../schemas/stock";
import { useWarehouses } from "./warehouses";

// 정렬 옵션 → 백엔드 pageable sort 파라미터 (Stock 엔티티 필드 기준)
export type StockSort = "itemName" | "currentStock" | "safetyStock";

const SORT_PARAM: Record<StockSort, string> = {
  itemName: "itemName,asc", // 부품명순(기본)
  currentStock: "currentStock,asc", // 현재고 적은순
  safetyStock: "safetyStock,desc", // 안전재고 많은순
};

export interface StockListParams {
  warehouseId?: number;
  scope?: StockScope; // 본사/지점 통합(창고 type) — warehouseId 미지정 시 그 소속 전 창고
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

// GET /api/stocks — condition은 flat 바인딩(warehouseId/status/keyword), page 1-base→0-base
async function fetchStockList(params: StockListParams): Promise<StockListResult> {
  const { data } = await api.get<StockPageApiResponse>("/stocks", {
    params: {
      warehouseId: params.warehouseId,
      scope: params.scope,
      status: params.status && params.status !== "ALL" ? params.status : undefined,
      keyword: params.keyword?.trim() || undefined,
      sort: SORT_PARAM[params.sort],
      page: params.page - 1,
      size: params.pageSize,
    },
  });
  return {
    items: parseRows(data.content, stockListItemSchema, "stock"),
    total: data.totalElements,
  };
}

// 소속 유형 필터 — /stocks/counts scope 파라미터 값.
export type StockScope = "HQ" | "BRANCH";

// GET /api/stocks/counts — 재고 상태 집계.
// warehouseCode 주면 그 창고만, scope 주면 그 소속(본사/지점) 전체, 둘 다 없으면 전사.
async function fetchStockCounts(
  warehouseCode?: string,
  scope?: StockScope,
): Promise<StockStatusCount> {
  const { data } = await api.get<StockStatusCount>("/stocks/counts", {
    params: { warehouseCode, scope },
  });
  return stockStatusCountSchema.parse(data);
}

// 특정 sku의 전 창고 재고 행 (상세 패널: 창고별 바 + 총계 계산). keyword 검색 후 sku 정확매칭만.
async function fetchStocksBySku(sku: string): Promise<StockListItem[]> {
  const { data } = await api.get<StockPageApiResponse>("/stocks", {
    params: { keyword: sku, size: 100 },
  });
  return parseRows(data.content, stockListItemSchema, "stock").filter((s) => s.sku === sku);
}

// 특정 sku의 최근 이동 (상세 패널). report는 createdAt desc 기본 정렬.
async function fetchRecentMovementsBySku(sku: string): Promise<Movement[]> {
  const { data } = await api.get<MovementPageApiResponse>("/stock-movements/report", {
    params: { sku, size: 7 },
  });
  return parseRows(data.content, movementSchema, "movement");
}

export function useStockList(params: StockListParams, enabled = true) {
  return useQuery({
    queryKey: ["stocks", "list", params],
    queryFn: () => fetchStockList(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

// warehouseCode 주면 그 창고, scope(HQ/BRANCH) 주면 그 소속 전체, 둘 다 없으면 전사.
export function useStockCounts(warehouseCode?: string, scope?: StockScope) {
  return useQuery({
    queryKey: ["stocks", "counts", warehouseCode ?? null, scope ?? null],
    queryFn: () => fetchStockCounts(warehouseCode, scope),
  });
}

/** 본사(HQ)·지점(DEALER) 부족/품절 집계. */
export interface StockCountsByType {
  hq: { shortage: number; none: number };
  dealer: { shortage: number; none: number };
}

/**
 * 소속 유형별 부족/품절 집계 (관리자 통합 카드용).
 * /stocks/counts에 유형 필터가 없어, 활성 창고를 유형별로 모아 창고별 집계를 합산한다.
 * (창고 수가 적어 전량 조회가 안전 — warehouses.ts 주석 참고)
 * enabled=false면 창고별 요청을 보내지 않는다(관리자 외 불필요한 N요청 방지).
 */
export function useStockCountsByType(enabled: boolean): {
  data: StockCountsByType;
  isLoading: boolean;
} {
  const { data: warehouses, isLoading: whLoading } = useWarehouses();
  const active = (warehouses ?? []).filter((w) => w.active);

  const results = useQueries({
    queries: active.map((w) => ({
      queryKey: ["stocks", "counts", w.code],
      queryFn: () => fetchStockCounts(w.code),
      enabled,
    })),
  });

  const data: StockCountsByType = {
    hq: { shortage: 0, none: 0 },
    dealer: { shortage: 0, none: 0 },
  };
  active.forEach((w, i) => {
    const c = results[i]?.data;
    if (!c) return;
    const bucket = w.type === "HQ" ? data.hq : data.dealer;
    bucket.shortage += c.shortage;
    bucket.none += c.none;
  });

  const isLoading = enabled && (whLoading || results.some((r) => r.isLoading));
  return { data, isLoading };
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
