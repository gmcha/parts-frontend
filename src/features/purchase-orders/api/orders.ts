import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { formatKstDate, formatKstDateTime } from "@/lib/datetime";
import { mapSafe } from "@/lib/zodList";

import type { Order, OrderDetail, OrderStatus } from "../schemas/order";
import { orderDetailSchema, orderSchema } from "../schemas/order";

export type OrderSort = "orderedAt" | "createdAt" | "updatedAt";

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
  arriving: number; // 입고 처리 필요 (CONFIRMED)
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
}

// OffsetDateTime → KST "2026-05-20" (offset 무시 slice는 9시간 어긋나므로 formatKst 사용)
const toDate = (v: string | null): string | null => (v ? formatKstDate(v) : null);

function toOrder(it: PoListApiItem): Order {
  const orderedAt = toDate(it.orderedAt) ?? "";
  return orderSchema.parse({
    id: it.poNumber, // 백엔드엔 별도 id가 없어 PO번호를 식별자로 사용
    poNo: it.poNumber,
    vendorName: it.vendorName,
    vendorCode: it.vendorCode,
    orderedAt,
    lineCount: it.lineCount,
    totalQty: it.totalQuantity,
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
  };

  return {
    items: mapSafe(listRes.data.content, toOrder, "order"),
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
  receivedAt: string | null;
  rejectReason: string | null;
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

// OffsetDateTime → KST "2026-05-20 14:32"
const toDateTime = (v: string | null): string => (v ? formatKstDateTime(v) : "");

async function fetchOrderDetail(id: string): Promise<OrderDetail> {
  const [detailRes, historyRes] = await Promise.all([
    api.get<PoDetailApiResponse>(`/purchase-orders/${id}`),
    // 이력 엔드포인트가 없거나 실패해도 상세는 보여준다.
    api
      .get<PoHistoryApiResponse>(`/purchase-orders/${id}/history`)
      .catch(() => ({ data: { poNumber: id, history: [] } as PoHistoryApiResponse })),
  ]);
  const d = detailRes.data;

  const lines = d.lines.map((l) => {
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
      amount: l.unitPriceSnapshot * l.quantity,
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
    receivedAt: toDate(d.receivedAt),
    rejectReason: d.rejectReason ?? null,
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
    // 삭제 직후 재조회 404 등은 화면이 "불러오지 못했습니다"로 처리 → 토스트 노이즈 억제.
    meta: { errorToast: false },
  });
}

export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: ["purchase-orders", params],
    queryFn: () => fetchOrders(params),
    placeholderData: keepPreviousData,
  });
}
