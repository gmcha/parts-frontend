import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type {
  SalesOrder,
  SalesOrderDetail,
  SalesOrderInput,
  SalesOrderStatus,
} from "../schemas/salesOrder";
import { salesOrderDetailSchema, salesOrderSchema } from "../schemas/salesOrder";
import { MOCK_ITEM_CATALOG } from "./itemStock";

export type SalesOrderSort = "requestedAtDesc" | "requestedAtAsc";

export const DEFAULT_SALES_ORDER_SORT: SalesOrderSort = "requestedAtDesc";

export interface SalesOrderListParams {
  keyword?: string;
  status?: SalesOrderStatus | "ALL";
  fromDate?: string;
  toDate?: string;
  sort?: SalesOrderSort;
  page: number;
  pageSize: number;
}

export interface SalesOrderStats {
  total: number; // 전체 요청 (취소 제외)
  requested: number; // 승인 대기 (REQUESTED)
  shipped: number; // 도착 대기 (SHIPPED)
}

export interface SalesOrderListResult {
  items: SalesOrder[];
  total: number;
  stats: SalesOrderStats;
}

// ───────── 임시 목업 저장소 (Sales 백엔드 연동 전까지) ─────────
// 실제 연동 시엔 아래 fetch/mutate 함수들을 api 호출로 교체한다.
//   목록  : GET    /api/sales-orders
//   상세  : GET    /api/sales-orders/{reqNo}
//   생성  : POST   /api/sales-orders            (임시저장 → DRAFT)
//   수정  : PUT    /api/sales-orders/{reqNo}
//   제출  : PATCH  /api/sales-orders/{reqNo}/submit  (DRAFT → REQUESTED)
//   삭제  : DELETE /api/sales-orders/{reqNo}
const MOCK_BRANCH_CODE = "BR-04";

function statusFor(i: number): SalesOrderStatus {
  if (i === 0) return "DRAFT";
  const cycle: SalesOrderStatus[] = [
    "SHIPPED",
    "REQUESTED",
    "DELIVERED",
    "DELIVERED",
    "REJECTED",
    "DELIVERED",
    "CANCELED",
    "DELIVERED",
    "SHIPPED",
  ];
  return cycle[(i - 1) % cycle.length];
}

// 카탈로그에서 라인 n개를 (요청 수량과 함께) 뽑는다
function buildLines(offset: number, count: number): SalesOrderDetail["lines"] {
  return Array.from({ length: count }, (_, k) => {
    const item = MOCK_ITEM_CATALOG[(offset + k) % MOCK_ITEM_CATALOG.length];
    return {
      partId: item.id,
      partCode: item.code,
      partName: item.name,
      unit: item.unit,
      qty: ((offset + k) % 10) * 10 + 10,
      currentStock: item.currentStock,
      safetyStock: item.safetyStock,
      stockLevel: item.stockLevel,
    };
  });
}

function makeMockRequests(): SalesOrderDetail[] {
  // 기준일 2026-05-22부터 거슬러 올라가며 생성
  const base = new Date("2026-05-22T09:42:00");
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(base.getTime() - i * 1000 * 60 * 60 * 27); // 약 27시간 간격
    const requestedAt = d.toISOString().slice(0, 16).replace("T", " ");
    return {
      id: `REQ-2026-${String(512 - i).padStart(4, "0")}`,
      reqNo: `REQ-2026-${String(512 - i).padStart(4, "0")}`,
      status: statusFor(i),
      branchCode: MOCK_BRANCH_CODE,
      memo: i === 0 ? "요청 사유, 우선 출고 사항 등을 본사에 전달" : null,
      requestedAt,
      lines: buildLines(i, (i % 5) + 1),
    };
  });
}

// 모듈 수명 동안 유지되는 가변 저장소 (생성/수정/삭제가 반영되도록)
const mockStore: SalesOrderDetail[] = makeMockRequests();

function toRow(d: SalesOrderDetail): SalesOrder {
  const totalQty = d.lines.reduce((sum, l) => sum + l.qty, 0);
  return salesOrderSchema.parse({
    id: d.id,
    reqNo: d.reqNo,
    requestedAt: d.requestedAt,
    lineCount: d.lines.length,
    totalQty,
    unit: d.lines[0]?.unit ?? "EA",
    status: d.status,
  });
}

async function fetchSalesOrders(params: SalesOrderListParams): Promise<SalesOrderListResult> {
  await new Promise((r) => setTimeout(r, 250)); // 네트워크 흉내

  let rows = [...mockStore];
  if (params.keyword) {
    const kw = params.keyword.toLowerCase();
    rows = rows.filter(
      (d) =>
        d.reqNo.toLowerCase().includes(kw) ||
        d.lines.some(
          (l) => l.partName.toLowerCase().includes(kw) || l.partCode.toLowerCase().includes(kw),
        ),
    );
  }
  if (params.status && params.status !== "ALL") {
    rows = rows.filter((d) => d.status === params.status);
  }
  if (params.fromDate) rows = rows.filter((d) => d.requestedAt.slice(0, 10) >= params.fromDate!);
  if (params.toDate) rows = rows.filter((d) => d.requestedAt.slice(0, 10) <= params.toDate!);

  rows.sort((a, b) =>
    params.sort === "requestedAtAsc"
      ? a.requestedAt.localeCompare(b.requestedAt)
      : b.requestedAt.localeCompare(a.requestedAt),
  );

  const stats: SalesOrderStats = {
    total: mockStore.filter((d) => d.status !== "CANCELED").length,
    requested: mockStore.filter((d) => d.status === "REQUESTED").length,
    shipped: mockStore.filter((d) => d.status === "SHIPPED").length,
  };

  const total = rows.length;
  const start = (params.page - 1) * params.pageSize;
  const items = rows.slice(start, start + params.pageSize).map(toRow);
  return { items, total, stats };
}

async function fetchSalesOrderDetail(reqNo: string): Promise<SalesOrderDetail> {
  await new Promise((r) => setTimeout(r, 200));
  const found = mockStore.find((d) => d.reqNo === reqNo);
  if (!found) throw new Error("요청을 찾을 수 없습니다.");
  return salesOrderDetailSchema.parse(found);
}

// ── 목업 변이 헬퍼 (mutations에서 사용) ──
function nextReqNo(): string {
  const max = mockStore.reduce((m, d) => {
    const n = Number(d.reqNo.split("-").pop());
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `REQ-2026-${String(max + 1).padStart(4, "0")}`;
}

export function mockCreateDraft(input: SalesOrderInput): { reqNo: string } {
  const reqNo = nextReqNo();
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  mockStore.unshift({
    id: reqNo,
    reqNo,
    status: "DRAFT",
    branchCode: MOCK_BRANCH_CODE,
    memo: input.memo?.trim() || null,
    requestedAt: now,
    lines: input.lines,
  });
  return { reqNo };
}

export function mockUpdateDraft(reqNo: string, input: SalesOrderInput): void {
  const target = mockStore.find((d) => d.reqNo === reqNo);
  if (!target) throw new Error("요청을 찾을 수 없습니다.");
  target.memo = input.memo?.trim() || null;
  target.lines = input.lines;
}

export function mockSubmit(reqNo: string): void {
  const target = mockStore.find((d) => d.reqNo === reqNo);
  if (!target) throw new Error("요청을 찾을 수 없습니다.");
  target.status = "REQUESTED";
}

export function mockDelete(reqNo: string): void {
  const idx = mockStore.findIndex((d) => d.reqNo === reqNo);
  if (idx >= 0) mockStore.splice(idx, 1);
}
// ──────────────────────────────────────────────────────────

export function useSalesOrders(params: SalesOrderListParams) {
  return useQuery({
    queryKey: ["sales-orders", params],
    queryFn: () => fetchSalesOrders(params),
    placeholderData: keepPreviousData,
  });
}

export function useSalesOrder(reqNo: string) {
  return useQuery({
    queryKey: ["sales-orders", reqNo],
    queryFn: () => fetchSalesOrderDetail(reqNo),
    enabled: Boolean(reqNo),
  });
}
