import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { Order, OrderDetail, OrderStatus } from "../schemas/order";
import { orderDetailSchema, orderSchema } from "../schemas/order";

export type OrderSort = "orderedAt" | "expectedArrival" | "createdAt" | "updatedAt";

export const DEFAULT_ORDER_SORT: OrderSort = "updatedAt";

export interface OrderListParams {
  keyword?: string;
  status?: OrderStatus | "ALL";
  fromDate?: string;
  toDate?: string;
  sort?: OrderSort;
  page: number;
  pageSize: number;
}

export interface OrderStats {
  total: number;
  pendingApproval: number; // 승인 대기 (DRAFT)
  arriving: number; // 도착 예정 (CONFIRMED)
  overdueCount: number; // 지연 (미입고 & 도착 예정일 경과)
}

export interface OrderListResult {
  items: Order[];
  total: number;
  stats: OrderStats;
}

// 백엔드 발주 목록 응답 (CommonResponse.Offset<PurchaseOrderListResponse>)
interface PoListApiItem {
  poNumber: string;
  vendorCode: string;
  vendorName: string;
  orderedAt: string; // OffsetDateTime
  expectedArrival: string | null;
  lineCount: number;
  totalQuantity: number;
  totalAmount: number;
  status: OrderStatus;
}
interface PoListApiResponse {
  content: PoListApiItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
// 백엔드 발주 통계 응답 (PurchaseOrderStatsResponse)
interface PoStatsApiResponse {
  activeCount: number;
  pendingCount: number;
  expectedArrivalCount: number;
  overdueCount: number;
}

// OffsetDateTime("2026-05-20T14:32:00+09:00") → "2026-05-20"
const toDate = (v: string | null): string | null => (v ? v.slice(0, 10) : null);

function toOrder(it: PoListApiItem): Order {
  const orderedAt = toDate(it.orderedAt) ?? "";
  return orderSchema.parse({
    id: it.poNumber, // 백엔드엔 별도 id가 없어 PO번호를 식별자로 사용
    poNo: it.poNumber,
    vendorName: it.vendorName,
    vendorCode: it.vendorCode,
    orderedAt,
    expectedAt: toDate(it.expectedArrival),
    lineCount: it.lineCount,
    totalQty: it.totalQuantity,
    unit: "EA", // 목록 응답에 단위가 없어 기본값
    totalAmount: it.totalAmount,
    status: it.status,
    createdAt: orderedAt, // 목록 응답에 없어 발주일로 대체
    updatedAt: orderedAt,
  });
}

async function fetchOrders(params: OrderListParams): Promise<OrderListResult> {
  const [listRes, statsRes] = await Promise.all([
    api.get<PoListApiResponse>("/purchase-orders", {
      params: {
        search: params.keyword || undefined,
        status: params.status && params.status !== "ALL" ? params.status : undefined,
        fromDate: params.fromDate || undefined,
        toDate: params.toDate || undefined,
        sort: params.sort ?? DEFAULT_ORDER_SORT,
        page: params.page - 1, // 프론트 1-base → 백엔드 0-base
        size: params.pageSize,
      },
    }),
    api.get<PoStatsApiResponse>("/purchase-orders/stats"),
  ]);

  const stats: OrderStats = {
    total: statsRes.data.activeCount,
    pendingApproval: statsRes.data.pendingCount,
    arriving: statsRes.data.expectedArrivalCount,
    overdueCount: statsRes.data.overdueCount,
  };

  return {
    items: listRes.data.content.map(toOrder),
    total: listRes.data.totalElements,
    stats,
  };
}

// 백엔드 발주 상세 응답 (PurchaseOrderDetailResponse)
interface PoDetailApiLine {
  lineNo: number;
  sku: string;
  nameSnapshot: string;
  unitSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  receivedQuantity: number;
}
interface PoDetailApiResponse {
  poNumber: string;
  status: OrderStatus;
  vendorCode: string;
  vendorName: string;
  targetWarehouseCode: string;
  targetWarehouseName: string;
  expectedArrival: string | null;
  receivedAt: string | null;
  note: string | null;
  totalAmount: number;
  createdBy: string;
  createdName: string;
  approvedBy: string | null;
  approvedName: string | null;
  lines: PoDetailApiLine[];
  createdAt: string;
  updatedAt: string;
}
// 백엔드 변경 이력 응답 (PurchaseOrderHistoryResponse) — 메시지·부서는 없음
interface PoHistoryApiResponse {
  poNumber: string;
  history: { status: OrderStatus; at: string; name: string | null }[];
}

// OffsetDateTime → "2026-05-20 14:32"
const toDateTime = (v: string | null): string => (v ? v.slice(0, 16).replace("T", " ") : "");

async function fetchOrderDetail(id: string): Promise<OrderDetail> {
  const [detailRes, historyRes] = await Promise.all([
    api.get<PoDetailApiResponse>(`/purchase-orders/${id}`),
    api.get<PoHistoryApiResponse>(`/purchase-orders/${id}/history`),
  ]);
  const d = detailRes.data;

  const lines = d.lines.map((l) => {
    const amount = l.unitPriceSnapshot * l.quantity;
    const status =
      l.receivedQuantity <= 0
        ? "WAITING"
        : l.receivedQuantity >= l.quantity
          ? "COMPLETED"
          : "PARTIAL";
    return {
      partCode: l.sku,
      partName: l.nameSnapshot,
      unit: l.unitSnapshot,
      orderedQty: l.quantity,
      receivedQty: l.receivedQuantity,
      unitPrice: l.unitPriceSnapshot,
      amount,
      status: status as "WAITING" | "PARTIAL" | "COMPLETED",
    };
  });

  return orderDetailSchema.parse({
    id: d.poNumber,
    poNo: d.poNumber,
    status: d.status,
    vendorName: d.vendorName,
    vendorCode: d.vendorCode,
    warehouseName: d.targetWarehouseName,
    warehouseCode: d.targetWarehouseCode,
    memo: d.note ?? null,
    createdAt: toDate(d.createdAt) ?? "",
    expectedAt: toDate(d.expectedArrival),
    receivedAt: toDate(d.receivedAt),
    author: d.createdName,
    authorCode: d.createdBy,
    confirmer: d.approvedName,
    confirmerCode: d.approvedBy,
    totalAmount: d.totalAmount,
    lastModifiedAt: toDateTime(d.updatedAt),
    lines,
    history: historyRes.data.history.map((h, idx) => ({
      id: `${h.status}-${idx}`,
      status: h.status,
      at: toDateTime(h.at),
      by: h.name ?? "—",
      byRole: "", // 백엔드 이력에 부서 정보 없음
      message: "", // 백엔드 이력에 메시지 없음
    })),
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ["purchase-orders", id],
    queryFn: () => fetchOrderDetail(id),
    enabled: Boolean(id),
  });
}

export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: ["purchase-orders", params],
    queryFn: () => fetchOrders(params),
    placeholderData: keepPreviousData,
  });
}
