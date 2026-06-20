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
  totalLineCount?: number | null;
  totalItemQuantity?: number | null;
  lines: SoDetailApiLine[];
  // 변경 이력은 별도 엔드포인트가 없어, 상태 전이 타임스탬프 필드들에서 파생한다.
  draftAt?: string | null;
  draftName?: string | null;
  draftBy?: string | null;
  requestedAt?: string | null;
  requestedName?: string | null;
  requestedBy?: string | null;
  approvedAt?: string | null;
  approvedName?: string | null;
  approvedBy?: string | null;
  canceledAt?: string | null;
  canceledName?: string | null;
  canceledBy?: string | null;
  rejectedAt?: string | null;
  rejectedName?: string | null;
  rejectedBy?: string | null;
  rejectCause?: string | null;
  rejectNote?: string | null;
  shippedAt?: string | null;
  receivedAt?: string | null;
  receivedName?: string | null;
  receivedBy?: string | null;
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
// OffsetDateTime → "2026-05-20 14:32"
const toDateTime = (v: string | null): string => (v ? v.slice(0, 16).replace("T", " ") : "");

// 거절 사유 코드 → 라벨 (백엔드 RejectCause enum)
const REJECT_CAUSE_LABEL: Record<string, string> = {
  INSUFFICIENT_STOCK: "재고 부족",
  POLICY_VIOLATION: "정책 위반",
  DUPLICATE_REQUEST: "중복 요청",
  OTHER: "기타",
};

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

// ───────── 상세 (수정 프리필 + 상세 화면) ─────────
export interface SalesOrderHistoryEvent {
  key: string;
  status: SalesOrderStatus;
  label: string;
  at: string; // "2026-06-20 12:01"
  actorName: string | null;
  actorBy: string | null; // 사번/지점 등 보조 식별자
  note?: string;
}

export interface SalesOrderDetail {
  soNumber: string;
  status: SalesOrderStatus;
  warehouse: MyWarehouse;
  note: string | null;
  totalLineCount: number;
  totalItemQuantity: number;
  lines: SalesOrderLineInput[];
  history: SalesOrderHistoryEvent[];
}

// 상태 전이 타임스탬프 필드들로 변경 이력 타임라인을 만든다(최신순).
function buildHistory(d: SoDetailApiResponse): SalesOrderHistoryEvent[] {
  const rejectNote =
    [d.rejectCause ? (REJECT_CAUSE_LABEL[d.rejectCause] ?? d.rejectCause) : null, d.rejectNote]
      .filter(Boolean)
      .join(" · ") || undefined;
  const raw = [
    {
      key: "draft",
      order: 0,
      at: d.draftAt,
      name: d.draftName,
      by: d.draftBy,
      status: "DRAFT",
      label: "임시저장",
    },
    {
      key: "requested",
      order: 1,
      at: d.requestedAt,
      name: d.requestedName,
      by: d.requestedBy,
      status: "REQUESTED",
      label: "요청",
    },
    {
      key: "canceled",
      order: 2,
      at: d.canceledAt,
      name: d.canceledName,
      by: d.canceledBy,
      status: "CANCELED",
      label: "취소",
    },
    {
      key: "approved",
      order: 2,
      at: d.approvedAt,
      name: d.approvedName,
      by: d.approvedBy,
      status: "APPROVED",
      label: "승인",
    },
    {
      key: "rejected",
      order: 2,
      at: d.rejectedAt,
      name: d.rejectedName,
      by: d.rejectedBy,
      status: "REJECTED",
      label: "거절",
      note: rejectNote,
    },
    {
      key: "shipped",
      order: 3,
      at: d.shippedAt,
      name: null,
      by: null,
      status: "SHIPPED",
      label: "배송 시작",
    },
    {
      key: "received",
      order: 4,
      at: d.receivedAt,
      name: d.receivedName,
      by: d.receivedBy,
      status: "DELIVERED",
      label: "입고 완료",
    },
  ] as const;

  return raw
    .filter((e) => e.at)
    .sort((a, b) => b.at!.localeCompare(a.at!) || b.order - a.order)
    .map((e) => ({
      key: e.key,
      status: e.status,
      label: e.label,
      at: toDateTime(e.at!),
      actorName: e.name ?? null,
      actorBy: e.by ?? null,
      note: "note" in e ? e.note : undefined,
    }));
}

function toDetail(d: SoDetailApiResponse): SalesOrderDetail {
  const lines = d.lines.map((l) => {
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
  });
  return {
    soNumber: d.soNumber,
    status: d.status,
    warehouse: { code: d.fromWarehouseCode, name: d.fromWarehouseName },
    note: d.note,
    totalLineCount: d.totalLineCount ?? lines.length,
    totalItemQuantity: d.totalItemQuantity ?? lines.reduce((s, l) => s + l.qty, 0),
    lines,
    history: buildHistory(d),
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
