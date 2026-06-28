import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { formatKstDateTime } from "@/lib/datetime";
import { mapSafe } from "@/lib/zodList";

import type {
  RejectCause,
  SalesOrder,
  SalesOrderLineInput,
  SalesOrderStatus,
  StockLevel,
} from "../schemas/salesOrder";
import { REJECT_CAUSE_LABEL, salesOrderSchema } from "../schemas/salesOrder";

// ───────── 백엔드 응답 타입 (Sales 8085, 게이트웨이 /api 경유) ─────────
interface SoListApiItem {
  soNumber: string;
  fromWarehouseCode: string;
  fromWarehouseName: string;
  requesterName: string | null;
  requestedAt: string; // OffsetDateTime
  itemCount: number;
  totalQuantity: number;
  totalAmount?: number | null;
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
export interface BranchKpiApiResponse {
  pendingArrivalCount: number;
  pendingBranchApprovalCount: number;
  pendingHqApprovalCount: number;
  recentReceivedCount: number;
  totalActiveCount: number;
}
// 상세 (GET /sales-orders/{soNumber}?includeStock=true)
interface SoDetailApiLine {
  lineNo: number;
  sku: string;
  nameSnapshot: string;
  unitPriceSnapshot?: number | null; // 주문 시점 단가 스냅샷
  unitSnapshot: string;
  quantity: number;
  fulfilledQuantity: number | null;
  lineAmount?: number | null; // 단가 × 수량 스냅샷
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
  toWarehouseCode?: string | null; // 본사(수신) 창고 — 승인 시 결정
  toWarehouseName?: string | null;
  status: SalesOrderStatus;
  note: string | null;
  totalAmount?: number | null;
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
  deliveredAt?: string | null;
  deliveredName?: string | null;
  deliveredBy?: string | null;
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

// OffsetDateTime → KST "2026-05-20 14:32" (offset 무시 slice는 9시간 어긋나므로 formatKst 사용)
const toDateTime = (v: string | null): string => (v ? formatKstDateTime(v) : "");

// 현재고/안전재고로 재고 수준 산출 (인벤토리 status가 없을 때의 표시용 기준).
// 현재고 0 이하는 품절(NONE)로 본다 — 프론트엔 예약 수량이 없어 현재고를 가용 근사로 사용.
export function levelFromStock(
  current: number | null | undefined,
  safety: number | null | undefined,
): StockLevel | null {
  if (current == null || safety == null) return null;
  if (current <= 0) return "NONE";
  // 안전재고 미만이면 부족 (status의 0<가용<안전 SHORTAGE와 동일 기준).
  if (safety > 0 && current < safety) return "SHORTAGE";
  return "NORMAL";
}

// 백엔드 재고 status → 화면 StockLevel. 인식 불가 값은 null(→ levelFromStock으로 폴백).
// status는 가용(현재고 − 예약) 기준 generated column: 가용≤0 NONE / 0<가용<안전 SHORTAGE / 그 외 NORMAL.
function statusToLevel(status: string | null | undefined): StockLevel | null {
  switch (status) {
    case "NONE":
    case "OUT_OF_STOCK":
      return "NONE";
    case "SHORTAGE":
      return "SHORTAGE";
    case "NORMAL":
    case "SUFFICIENT":
      return "NORMAL";
    default:
      return null;
  }
}

// ───────── 목록 ─────────
export interface SalesOrderListParams {
  keyword?: string;
  status?: SalesOrderStatus | "ALL";
  branchCode?: string; // 본사 전용 — 지점 필터 (지점 사용자면 무시됨)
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
    warehouseName: it.fromWarehouseName,
    warehouseCode: it.fromWarehouseCode,
    requesterName: it.requesterName,
    requestedAt: toDateTime(it.requestedAt),
    lineCount: it.itemCount,
    totalQty: it.totalQuantity,
    totalAmount: it.totalAmount ?? 0,
    status: it.status,
  });
}

async function fetchSalesOrders(params: SalesOrderListParams): Promise<SalesOrderListResult> {
  const { data } = await api.get<SoListApiResponse>("/sales-orders", {
    params: {
      keyword: params.keyword || undefined,
      statuses: params.status && params.status !== "ALL" ? params.status : undefined,
      branchCode: params.branchCode || undefined,
      startDate: params.startDate || undefined,
      endDate: params.endDate || undefined,
      page: params.page - 1, // 프론트 1-base → 백엔드 0-base
      size: params.pageSize,
    },
  });
  return { items: mapSafe(data.content, toRow, "salesOrder"), total: data.totalElements };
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
    queryFn: async (): Promise<BranchKpiApiResponse> => {
      const { data } = await api.get<BranchKpiApiResponse>("/sales-orders/kpis/branches");
      return data;
    },
    enabled,
  });
}

// ───────── 본사 KPI ─────────
interface HqKpiApiResponse {
  totalActiveCount: number;
  pendingApprovalCount: number;
}
export interface HqStats {
  total: number; // 전체 진행중
  requested: number; // 승인 대기
}

export function useHqKpis(enabled = true) {
  return useQuery({
    queryKey: ["sales-orders", "kpis", "hq"],
    queryFn: async (): Promise<HqStats> => {
      const { data } = await api.get<HqKpiApiResponse>("/sales-orders/kpis/hq");
      return { total: data.totalActiveCount, requested: data.pendingApprovalCount };
    },
    enabled,
  });
}

// ───────── 창고 옵션 (인벤토리 도메인 GET /warehouses/options) ─────────
// operation으로 용도별 창고 목록을 받는다: OUTBOUND=수신(출고) 창고(본사 승인),
// BRANCH_INBOUND=지점(입고) 창고(본사 목록 지점 필터).
export type WarehouseOperation = "OUTBOUND" | "BRANCH_INBOUND";

export interface WarehouseOption {
  code: string;
  name: string;
}
interface WarehouseOptionsApiResponse {
  content: { id: number; code: string; name: string }[];
}

export function useWarehouseOptions(operation: WarehouseOperation = "OUTBOUND", enabled = true) {
  return useQuery({
    queryKey: ["warehouse-options", operation],
    queryFn: async (): Promise<WarehouseOption[]> => {
      const { data } = await api.get<WarehouseOptionsApiResponse>("/warehouses/options", {
        params: { operation },
      });
      return data.content.map((w) => ({ code: w.code, name: w.name }));
    },
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

// ───────── 승인용 가용성 점검 (수신 창고 기준) ─────────
export type Availability = "APPROVABLE" | "SHORTAGE";

export interface AvailabilityLine {
  sku: string;
  requestedQuantity: number;
  availableStock: number;
  availability: Availability;
  shortageQuantity: number;
}
export interface AvailabilityResult {
  warehouseCode: string;
  bySku: Record<string, AvailabilityLine>;
  summary: { shortageLineCount: number; totalShortageQuantity: number; approvable: boolean };
}
interface AvailabilityApiResponse {
  warehouseCode: string;
  content: AvailabilityLine[];
  summary: { shortageLineCount: number; totalShortageQuantity: number; approvable: boolean };
}

async function fetchAvailability(
  soNumber: string,
  warehouseCode: string,
): Promise<AvailabilityResult> {
  const { data } = await api.get<AvailabilityApiResponse>(
    `/sales-orders/${encodeURIComponent(soNumber)}/availability`,
    { params: { warehouseCode } },
  );
  const bySku: Record<string, AvailabilityLine> = {};
  for (const l of data.content) bySku[l.sku] = l;
  return { warehouseCode: data.warehouseCode, bySku, summary: data.summary };
}

function availabilityQuery(soNumber: string, warehouseCode: string) {
  return {
    queryKey: ["sales-orders", "availability", soNumber, warehouseCode],
    enabled: Boolean(soNumber && warehouseCode),
    queryFn: () => fetchAvailability(soNumber, warehouseCode),
  };
}

export function useAvailability(soNumber: string, warehouseCode: string) {
  return useQuery(availabilityQuery(soNumber, warehouseCode));
}

// 본사 창고별 가용성 일괄 — 승인 화면 창고 리스트(창고마다 전체 품목 충족 여부).
export function useAvailabilities(soNumber: string, warehouseCodes: string[]) {
  return useQueries({
    queries: warehouseCodes.map((code) => availabilityQuery(soNumber, code)),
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
  requesterName: string | null; // 요청자 (REQUESTED 이후 표시)
  requestedAt: string | null; // 요청일시
  approverName: string | null; // 승인자 (SHIPPED 등에서 표시)
  hqWarehouse: MyWarehouse | null; // 본사(수신) 창고 — 승인 시 결정
  shippedAt: string | null; // 배송 시작일 (SHIPPED)
  rejectedAt: string | null; // 반려일 (REJECTED)
  rejectedName: string | null; // 반려자
  deliveredAt: string | null; // 배송 완료일 (DELIVERED)
  deliveredName: string | null; // 입고 등록자
  lastModifiedAt: string | null; // 최종 수정 (가장 최근 이력 시각)
  totalLineCount: number;
  totalItemQuantity: number;
  totalAmount: number; // 총 금액 (단가 스냅샷 합계)
  lines: SalesOrderLineInput[];
  history: SalesOrderHistoryEvent[];
}

// 상태 전이 타임스탬프 필드들로 변경 이력 타임라인을 만든다(최신순).
function buildHistory(d: SoDetailApiResponse): SalesOrderHistoryEvent[] {
  const rejectCauseLabel = d.rejectCause
    ? (REJECT_CAUSE_LABEL[d.rejectCause as RejectCause] ?? d.rejectCause)
    : null;
  const rejectNote = [rejectCauseLabel, d.rejectNote].filter(Boolean).join(" · ") || undefined;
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
      at: d.deliveredAt ?? d.receivedAt,
      name: d.deliveredName ?? d.receivedName,
      by: d.deliveredBy ?? d.receivedBy,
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
      unitPrice: l.unitPriceSnapshot ?? 0, // 주문 시점 단가 스냅샷
      currentStock,
      safetyStock,
      // 백엔드 status 우선, 없으면 현재고/안전재고로 산출
      stockLevel: statusToLevel(l.stock?.status) ?? levelFromStock(currentStock, safetyStock),
    };
  });
  const history = buildHistory(d);
  return {
    soNumber: d.soNumber,
    status: d.status,
    warehouse: { code: d.fromWarehouseCode, name: d.fromWarehouseName },
    note: d.note,
    requesterName: d.requestedName ?? null,
    requestedAt: toDateTime(d.requestedAt ?? null) || null,
    approverName: d.approvedName ?? null,
    hqWarehouse: d.toWarehouseCode
      ? { code: d.toWarehouseCode, name: d.toWarehouseName ?? d.toWarehouseCode }
      : null,
    shippedAt: toDateTime(d.shippedAt ?? null) || null,
    rejectedAt: toDateTime(d.rejectedAt ?? null) || null,
    rejectedName: d.rejectedName ?? null,
    deliveredAt: toDateTime(d.deliveredAt ?? d.receivedAt ?? null) || null,
    deliveredName: d.deliveredName ?? d.receivedName ?? null,
    lastModifiedAt: history[0]?.at ?? null,
    totalLineCount: d.totalLineCount ?? lines.length,
    totalItemQuantity: d.totalItemQuantity ?? lines.reduce((s, l) => s + l.qty, 0),
    totalAmount: d.totalAmount ?? lines.reduce((s, l) => s + l.qty * l.unitPrice, 0),
    lines,
    history,
  };
}

export function useSalesOrder(soNumber: string, enabled = true) {
  return useQuery({
    queryKey: ["sales-orders", "detail", soNumber],
    queryFn: async (): Promise<SalesOrderDetail> => {
      const { data } = await api.get<SoDetailApiResponse>(
        `/sales-orders/${encodeURIComponent(soNumber)}`,
        {
          params: { includeStock: true },
        },
      );
      return toDetail(data);
    },
    enabled: enabled && Boolean(soNumber),
    // 삭제 직후 재조회 404 등은 화면이 처리 → 토스트 노이즈 억제.
    meta: { errorToast: false },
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
