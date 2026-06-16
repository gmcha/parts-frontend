import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { Order, OrderStatus } from "../schemas/order";
import { orderSchema } from "../schemas/order";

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
  };
});
// ──────────────────────────────────────────────────

export type OrderSort = "ORDERED_DESC" | "ORDERED_ASC" | "AMOUNT_DESC" | "AMOUNT_ASC";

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
}

export interface OrderListResult {
  items: Order[];
  total: number;
  stats: OrderStats;
}

const SORTERS: Record<OrderSort, (a: Order, b: Order) => number> = {
  ORDERED_DESC: (a, b) => b.orderedAt.localeCompare(a.orderedAt),
  ORDERED_ASC: (a, b) => a.orderedAt.localeCompare(b.orderedAt),
  AMOUNT_DESC: (a, b) => b.totalAmount - a.totalAmount,
  AMOUNT_ASC: (a, b) => a.totalAmount - b.totalAmount,
};

async function fetchOrders(params: OrderListParams): Promise<OrderListResult> {
  // ▼ 실제 백엔드 연동 시엔 이 두 줄로 교체:
  //   const { data } = await api.get('/purchase-orders', { params })
  //   return data
  await new Promise((r) => setTimeout(r, 300)); // 네트워크 흉내

  const stats: OrderStats = {
    total: MOCK_ORDERS.length,
    pendingApproval: MOCK_ORDERS.filter((o) => o.status === "DRAFT").length,
    arriving: MOCK_ORDERS.filter((o) => o.status === "CONFIRMED").length,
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

  rows = [...rows].sort(SORTERS[params.sort ?? "ORDERED_DESC"]);

  const total = rows.length;
  const start = (params.page - 1) * params.pageSize;
  const items = rows.slice(start, start + params.pageSize).map((o) => orderSchema.parse(o));
  return { items, total, stats };
}

export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: ["purchase-orders", params],
    queryFn: () => fetchOrders(params),
    placeholderData: keepPreviousData,
  });
}
