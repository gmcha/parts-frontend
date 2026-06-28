import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { subDays } from "date-fns";

import { api } from "@/lib/axios";
import { formatKstDate } from "@/lib/datetime";
import { toastSuccess } from "@/lib/toast";
import { mapSafe } from "@/lib/zodList";

import type {
  CreatedItem,
  ItemCategory,
  ItemDetail,
  ItemListItem,
  ItemStatus,
} from "../schemas/item";
import { createdItemSchema, itemDetailSchema, itemListItemSchema } from "../schemas/item";

// UI 정렬 옵션 (recentUpdated는 백엔드 updatedAt 미노출로 제거). 백엔드 매핑은 SORT_BY 참조.
export type ItemSort = "recentCreated" | "code";

export interface ItemListParams {
  keyword?: string;
  category?: ItemCategory | "ALL";
  status?: ItemStatus | "ALL";
  sort?: ItemSort;
  page: number;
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

// OffsetDateTime → KST "2026-05-20" (offset 무시 slice는 9시간 어긋나므로 formatKst 사용)
const toDate = (v: string): string => formatKstDate(v);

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
  // 페이지 크기는 백엔드가 10으로 고정(size 파라미터 없음) — 프론트는 page만 보낸다.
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
    items: mapSafe(data.content, toListItem, "item"),
    total: data.totalElements,
    totalPages: data.totalPages,
  };
}

// ───────── inventory(8083) 재고 요약 ─────────
// per-sku 재고 요약 (GET /api/stocks/summary) — 백엔드가 단일 쿼리로 집계해 내려줌. 응답 필드 1:1 매핑.
// shortageWarehouses는 SHORTAGE(안전재고 미만)에 품절(NONE, 가용 0 이하)까지 포함한 부족 창고 수(백엔드 정의).
interface StockSummaryApiResponse {
  sku: string;
  totalStock: number;
  warehouseCount: number;
  shortageWarehouses: number;
}

interface ItemStockSummary {
  totalStock: number | null;
  warehouseCount: number | null;
  shortageWarehouses: number | null;
}

// 재고 서비스 장애/미배포 시에도 상세는 떠야 하므로 실패하면 null(=화면 "—")로 폴백.
async function fetchStockSummary(sku: string): Promise<ItemStockSummary> {
  try {
    const { data } = await api.get<StockSummaryApiResponse>("/stocks/summary", {
      params: { sku },
    });
    return {
      totalStock: data.totalStock,
      warehouseCount: data.warehouseCount,
      shortageWarehouses: data.shortageWarehouses,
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

// GET /api/items/{sku} — 단건 조회 (수정 모달 prefill용). useItem(상세 집계)과 별개 키.
async function fetchItemBySku(sku: string): Promise<CreatedItem> {
  const { data } = await api.get(`/items/${encodeURIComponent(sku)}`);
  return createdItemSchema.parse(data);
}

export function useItemBySku(sku: string | null) {
  return useQuery({
    queryKey: ["items", "single", sku],
    queryFn: () => fetchItemBySku(sku as string),
    enabled: Boolean(sku),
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
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" });
      toastSuccess(
        vars.status === "ACTIVE" ? "부품을 활성화했습니다." : "부품을 비활성화했습니다.",
      );
    },
  });
}
