import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { Order, OrderDetail, OrderStatus } from "../schemas/order";
import { orderDetailSchema, orderSchema } from "../schemas/order";

// ───────── 임시 목업 데이터 (백엔드 연동 전까지) ─────────
const VENDORS = [
  { name: "(주)동성정밀", code: "SUP-014" },
  { name: "한영오토파츠", code: "SUP-007" },
  { name: "(주)경광전자", code: "SUP-022" },
  { name: "대성브레이크", code: "SUP-001" },
  { name: "성신아이텍", code: "SUP-018" },
  { name: "(주)두산시스플랜", code: "SUP-011" },
];
const STATUSES: OrderStatus[] = ["DRAFT", "CONFIRMED", "RECEIVED", "CANCELED"];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

const MOCK_ORDERS: Order[] = Array.from({ length: 186 }, (_, i) => {
  const n = i + 1;
  const vendor = VENDORS[i % VENDORS.length];
  const status = STATUSES[i % 7 === 6 ? 3 : i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2];
  const orderMonth = (i % 5) + 2; // 2~6월
  const orderDay = (i % 27) + 1;
  const orderedAt = `2026-${pad(orderMonth)}-${pad(orderDay)}`;
  const leadDays = (i % 9) + 2;
  const expectedDay = orderDay + leadDays;
  const expectedAt =
    status === "CANCELED" && i % 2 === 0
      ? null
      : `2026-${pad(orderMonth + (expectedDay > 28 ? 1 : 0))}-${pad(expectedDay > 28 ? expectedDay - 28 : expectedDay)}`;
  return {
    id: String(n),
    poNo: `PO-2026-${String(600 - i).padStart(4, "0")}`,
    vendorName: vendor.name,
    vendorCode: vendor.code,
    orderedAt,
    expectedAt,
    lineCount: (i % 6) + 1,
    totalQty: ((i * 137) % 1500) + 24,
    unit: "EA",
    totalAmount: ((n * 1_240_000) % 95_000_000) + 1_200_000,
    status,
    createdAt: orderedAt,
    updatedAt: `2026-${pad(orderMonth)}-${pad(Math.min(orderDay + (i % 4), 28))}`,
  };
});
// ──────────────────────────────────────────────────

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

const SORTERS: Record<OrderSort, (a: Order, b: Order) => number> = {
  orderedAt: (a, b) => b.orderedAt.localeCompare(a.orderedAt), // 발주일 내림차순
  expectedArrival: (a, b) => (a.expectedAt ?? "9999").localeCompare(b.expectedAt ?? "9999"), // 도착 예정일 오름차순 (미정은 뒤로)
  createdAt: (a, b) => b.createdAt.localeCompare(a.createdAt), // 생성일 내림차순
  updatedAt: (a, b) => b.updatedAt.localeCompare(a.updatedAt), // 수정일 내림차순
};

async function fetchOrders(params: OrderListParams): Promise<OrderListResult> {
  // ▼ 실제 백엔드 연동 시엔 이 두 줄로 교체:
  //   const { data } = await api.get('/purchase-orders', { params })
  //   return data
  await new Promise((r) => setTimeout(r, 300)); // 네트워크 흉내

  const today = new Date().toISOString().slice(0, 10);
  const stats: OrderStats = {
    total: MOCK_ORDERS.length,
    pendingApproval: MOCK_ORDERS.filter((o) => o.status === "DRAFT").length,
    arriving: MOCK_ORDERS.filter((o) => o.status === "CONFIRMED").length,
    overdueCount: MOCK_ORDERS.filter(
      (o) =>
        o.status !== "RECEIVED" &&
        o.status !== "CANCELED" &&
        o.expectedAt !== null &&
        o.expectedAt < today,
    ).length,
  };

  let rows = MOCK_ORDERS;
  if (params.keyword) {
    const kw = params.keyword.toLowerCase();
    rows = rows.filter(
      (o) => o.poNo.toLowerCase().includes(kw) || o.vendorName.toLowerCase().includes(kw),
    );
  }
  if (params.status && params.status !== "ALL")
    rows = rows.filter((o) => o.status === params.status);
  if (params.fromDate) rows = rows.filter((o) => o.orderedAt >= params.fromDate!);
  if (params.toDate) rows = rows.filter((o) => o.orderedAt <= params.toDate!);

  rows = [...rows].sort(SORTERS[params.sort ?? DEFAULT_ORDER_SORT]);

  const total = rows.length;
  const start = (params.page - 1) * params.pageSize;
  const items = rows.slice(start, start + params.pageSize).map((o) => orderSchema.parse(o));
  return { items, total, stats };
}

// ───────── 상세 목업 ─────────
const MOCK_DETAIL_LINES = [
  {
    partCode: "HMC-EN-10042",
    partName: "엔진오일 필터 2.0L gasoline",
    unit: "EA",
    orderedQty: 200,
    unitPrice: 8400,
  },
  {
    partCode: "HMC-BR-20817",
    partName: "브레이크 패드 세트 (전륜)",
    unit: "SET",
    orderedQty: 60,
    unitPrice: 72000,
  },
  {
    partCode: "HMC-FN-11531",
    partName: "에어 클리너 카트리지",
    unit: "EA",
    orderedQty: 120,
    unitPrice: 14500,
  },
  {
    partCode: "HMC-IG-30551",
    partName: "스파크 플러그 (이리듐)",
    unit: "EA",
    orderedQty: 400,
    unitPrice: 6200,
  },
  {
    partCode: "HMC-AC-48229",
    partName: '와이퍼 블레이드 24"',
    unit: "EA",
    orderedQty: 300,
    unitPrice: 15300,
  },
];

async function fetchOrderDetail(id: string): Promise<OrderDetail> {
  // ▼ 실제 백엔드 연동 시엔 이 두 줄로 교체:
  //   const { data } = await api.get(`/purchase-orders/${id}`)
  //   return data
  await new Promise((r) => setTimeout(r, 300));

  const base = MOCK_ORDERS.find((o) => o.id === id) ?? MOCK_ORDERS[0];
  const received = base.status === "RECEIVED";
  const lines = MOCK_DETAIL_LINES.map((l) => ({
    ...l,
    receivedQty: received ? l.orderedQty : 0,
    amount: l.orderedQty * l.unitPrice,
    status: (received ? "COMPLETED" : "WAITING") as "COMPLETED" | "WAITING",
  }));
  const totalAmount = lines.reduce((sum, l) => sum + l.amount, 0);

  return orderDetailSchema.parse({
    id: base.id,
    poNo: base.poNo,
    status: base.status,
    vendorName: base.vendorName,
    vendorCode: base.vendorCode,
    warehouseName: "본사 중앙창고",
    warehouseCode: "WH-01",
    createdAt: base.orderedAt,
    expectedAt: base.expectedAt,
    receivedAt: base.status === "RECEIVED" ? (base.expectedAt ?? base.orderedAt) : null,
    author: "김민재",
    confirmer: base.status === "DRAFT" ? null : "김민재",
    totalAmount,
    lastModifiedAt: "2026-05-19 14:32",
    lines,
    history: [
      {
        id: "h1",
        status: "CONFIRMED",
        at: "2026-05-19 14:32",
        by: "박지운",
        byRole: "구매팀장",
        message: "발주 확정 · 공급사 자동 발송",
      },
      {
        id: "h2",
        status: "DRAFT",
        at: "2026-05-19 11:08",
        by: "김민재",
        byRole: "구매부",
        message: "스파크 플러그 수량 300 → 400 수정",
      },
      {
        id: "h3",
        status: "DRAFT",
        at: "2026-05-18 16:45",
        by: "김민재",
        byRole: "구매부",
        message: "신규 PO 생성 · 5개 라인 등록",
      },
    ],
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
