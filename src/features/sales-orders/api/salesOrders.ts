import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type {
  SalesOrder,
  SalesOrderLineInput,
  SalesOrderStatus,
  StockLevel,
} from "../schemas/salesOrder";
import { salesOrderSchema } from "../schemas/salesOrder";

// ───────── 백엔드 응답 타입 (Sales 8085, 게이트웨이 /api 경유) ─────────
interface SoListApiItem {
  soNumber: string;
  fromWarehouseCode: string;
  fromWarehouseName: string;
  requesterName: string | null;
  requestedAt: string; // OffsetDateTime
  itemCount: number;
  totalQuantity: number;
  status: SalesOrderStatus;
}
interface SoListApiResponse {
  content: SoListApiItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
// 지점 KPI (GET /sales-orders/kpis/branches)
interface BranchKpiApiResponse {
  totalActiveCount: number;
  pendingApprovalCount: number;
  pendingArrivalCount: number;
}
// 상세 (GET /sales-orders/{soNumber}?includeStock=true)
interface SoDetailApiLine {
  lineNo: number;
  sku: string;
  nameSnapshot: string;
  unitSnapshot: string;
  quantity: number;
  fulfilledQuantity: number | null;
  stock?: {
    currentStock?: number | null;
    safetyStock?: number | null;
    status?: string | null;
  } | null;
}
interface SoDetailApiResponse {
  soNumber: string;
  fromWarehouseCode: string;
  fromWarehouseName: string;
  status: SalesOrderStatus;
  note: string | null;
  lines: SoDetailApiLine[];
}
// 등록 폼 컨텍스트 (GET /sales-orders/form) — 서버가 내 소속 창고를 내려줌
interface CreateFormApiResponse {
  fromWarehouseCode: string;
  fromWarehouseName: string;
}
// 폼 부품 BFF (GET /sales-orders/form/items/{sku}?warehouseCode=)
interface FormItemApiResponse {
  warehouseCode: string;
  item: { sku: string; name: string; unit: string };
  stock?: { currentStock?: number | null; safetyStock?: number | null } | null;
}

// OffsetDateTime("2026-05-20T14:32:00+09:00") → "2026-05-20"
const toDate = (v: string | null): string => (v ? v.slice(0, 10) : "");

// 현재고/안전재고로 재고 수준 산출 (인벤토리 status가 없을 때의 표시용 기준).
export function levelFromStock(
  current: number | null | undefined,
  safety: number | null | undefined,
): StockLevel | null {
  if (current == null || safety == null) return null;
  if (safety <= 0) return current <= 0 ? "SHORTAGE" : "NORMAL";
  const ratio = current / safety;
  if (ratio < 0.5) return "SHORTAGE";
  if (ratio < 1) return "LOW";
  return "NORMAL";
}

// ───────── 목록 ─────────
export interface SalesOrderListParams {
  keyword?: string;
  status?: SalesOrderStatus | "ALL";
  startDate?: string;
  endDate?: string;
  page: number; // 1-base (프론트)
  pageSize: number;
}

export interface SalesOrderStats {
  total: number; // 전체 진행중 (totalActiveCount)
  requested: number; // 승인 대기 (pendingApprovalCount)
  shipped: number; // 도착 대기 (pendingArrivalCount)
}

export interface SalesOrderListResult {
  items: SalesOrder[];
  total: number;
}

function toRow(it: SoListApiItem): SalesOrder {
  return salesOrderSchema.parse({
    soNumber: it.soNumber,
    requestedAt: toDate(it.requestedAt),
    lineCount: it.itemCount,
    totalQty: it.totalQuantity,
    status: it.status,
  });
}

async function fetchSalesOrders(params: SalesOrderListParams): Promise<SalesOrderListResult> {
  const { data } = await api.get<SoListApiResponse>("/sales-orders", {
    params: {
      keyword: params.keyword || undefined,
      statuses: params.status && params.status !== "ALL" ? params.status : undefined,
      startDate: params.startDate || undefined,
      endDate: params.endDate || undefined,
      page: params.page - 1, // 프론트 1-base → 백엔드 0-base
      size: params.pageSize,
    },
  });
  return { items: data.content.map(toRow), total: data.totalElements };
}

export function useSalesOrders(params: SalesOrderListParams, enabled = true) {
  return useQuery({
    queryKey: ["sales-orders", "list", params],
    queryFn: () => fetchSalesOrders(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

// ───────── 지점 KPI ─────────
export function useBranchKpis(enabled = true) {
  return useQuery({
    queryKey: ["sales-orders", "kpis", "branch"],
    queryFn: async (): Promise<SalesOrderStats> => {
      const { data } = await api.get<BranchKpiApiResponse>("/sales-orders/kpis/branches");
      return {
        total: data.totalActiveCount,
        requested: data.pendingApprovalCount,
        shipped: data.pendingArrivalCount,
      };
    },
    enabled,
  });
}

// ───────── 등록 폼 컨텍스트 (내 소속 창고) ─────────
export interface MyWarehouse {
  code: string;
  name: string;
}

export function useCreateForm(enabled = true) {
  return useQuery({
    queryKey: ["sales-orders", "form"],
    queryFn: async (): Promise<MyWarehouse> => {
      const { data } = await api.get<CreateFormApiResponse>("/sales-orders/form");
      return { code: data.fromWarehouseCode, name: data.fromWarehouseName };
    },
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

// ───────── 상세 (수정 프리필) ─────────
export interface SalesOrderDetail {
  soNumber: string;
  status: SalesOrderStatus;
  warehouse: MyWarehouse;
  note: string | null;
  lines: SalesOrderLineInput[];
}

function toDetail(d: SoDetailApiResponse): SalesOrderDetail {
  return {
    soNumber: d.soNumber,
    status: d.status,
    warehouse: { code: d.fromWarehouseCode, name: d.fromWarehouseName },
    note: d.note,
    lines: d.lines.map((l) => {
      const currentStock = l.stock?.currentStock ?? null;
      const safetyStock = l.stock?.safetyStock ?? null;
      return {
        sku: l.sku,
        name: l.nameSnapshot,
        unit: l.unitSnapshot,
        qty: l.quantity,
        currentStock,
        safetyStock,
        stockLevel: levelFromStock(currentStock, safetyStock),
      };
    }),
  };
}

export function useSalesOrder(soNumber: string) {
  return useQuery({
    queryKey: ["sales-orders", "detail", soNumber],
    queryFn: async (): Promise<SalesOrderDetail> => {
      const { data } = await api.get<SoDetailApiResponse>(`/sales-orders/${soNumber}`, {
        params: { includeStock: true },
      });
      return toDetail(data);
    },
    enabled: Boolean(soNumber),
  });
}

// ───────── 폼 부품 단건 + 재고 (선택 시 호출) ─────────
export interface FormItemStock {
  sku: string;
  name: string;
  unit: string;
  currentStock: number | null;
  safetyStock: number | null;
  stockLevel: StockLevel | null;
}

// 부품 선택 시 sku+창고로 부품정보+재고를 받아온다 (Sales 폼 BFF).
export async function fetchFormItem(sku: string, warehouseCode: string): Promise<FormItemStock> {
  const { data } = await api.get<FormItemApiResponse>(
    `/sales-orders/form/items/${encodeURIComponent(sku)}`,
    { params: { warehouseCode } },
  );
  const currentStock = data.stock?.currentStock ?? null;
  const safetyStock = data.stock?.safetyStock ?? null;
  return {
    sku: data.item.sku,
    name: data.item.name,
    unit: data.item.unit,
    currentStock,
    safetyStock,
    stockLevel: levelFromStock(currentStock, safetyStock),
  };
}
