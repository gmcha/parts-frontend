import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/axios";

// ── 구매 발주 통계 (GET /api/purchase-orders/stats) ──────────────────────────
const poStatsSchema = z.object({
  activeCount: z.number(), // 진행 중인 구매 PO
  pendingCount: z.number(), // 승인 대기 발주
  expectedArrivalCount: z.number(), // 도착 예정 PO
  overdueCount: z.number(),
});
export type PoStats = z.infer<typeof poStatsSchema>;

export function usePoStats() {
  return useQuery({
    queryKey: ["dashboard", "po-stats"],
    queryFn: async (): Promise<PoStats> => {
      const { data } = await api.get("/purchase-orders/stats");
      return poStatsSchema.parse(data);
    },
    staleTime: 60 * 1000,
  });
}

// ── 본사 할 일 (GET /api/dashboard/hq/todos) ─────────────────────────────────
const hqTodosSchema = z.object({
  updatedAt: z.string(),
  tab: z.string(),
  totalCount: z.number(),
  pendingApprovalCount: z.number(),
  delayedArrivalCount: z.number(),
  items: z.array(
    z.object({
      requestNo: z.string(),
      branchName: z.string().nullable(),
      itemSummary: z.string(),
      quantity: z.number().nullable(),
      waitLabel: z.string().nullable(),
      isDelayed: z.boolean(),
    }),
  ),
});
export type HqTodos = z.infer<typeof hqTodosSchema>;
export type HqTodoTab = "PENDING_APPROVAL" | "DELAYED_ARRIVAL";

export function useHqTodos(tab: HqTodoTab, size = 8) {
  return useQuery({
    queryKey: ["dashboard", "hq-todos", tab, size],
    queryFn: async (): Promise<HqTodos> => {
      const { data } = await api.get("/dashboard/hq/todos", { params: { tab, size } });
      return hqTodosSchema.parse(data);
    },
    staleTime: 30 * 1000,
  });
}

// ── 지점 할 일 (GET /api/dashboard/branch/todos) — 요청자 소속 지점 한정 ────────
// 응답 items가 본사({requestNo,itemSummary,…})와 달리 부품 단위({sku,name,unit})라
// TodoList가 쓰는 TodoItem으로 매핑한다. isDelayed는 도착 미확인(DELAYED_ARRIVAL) 탭 기준.
const branchTodosApiSchema = z.object({
  updatedAt: z.string(),
  tab: z.string(),
  totalCount: z.number(),
  pendingApprovalCount: z.number(),
  delayedArrivalCount: z.number(),
  items: z.array(z.object({ sku: z.string(), name: z.string(), unit: z.string() })),
});

export function useBranchTodos(tab: HqTodoTab, size = 8) {
  return useQuery({
    queryKey: ["dashboard", "branch-todos", tab, size],
    queryFn: async (): Promise<HqTodos> => {
      // force는 캐시 미도입이라 true 시 400 → 아예 보내지 않는다.
      const { data } = await api.get("/dashboard/branch/todos", { params: { tab, size } });
      const p = branchTodosApiSchema.parse(data);
      return {
        updatedAt: p.updatedAt,
        tab: p.tab,
        totalCount: p.totalCount,
        pendingApprovalCount: p.pendingApprovalCount,
        delayedArrivalCount: p.delayedArrivalCount,
        items: p.items.map((it) => ({
          requestNo: it.sku,
          branchName: null,
          itemSummary: it.unit ? `${it.name} · ${it.unit}` : it.name,
          quantity: null,
          waitLabel: null,
          isDelayed: tab === "DELAYED_ARRIVAL",
        })),
      };
    },
    staleTime: 30 * 1000,
  });
}

// ── 판매 주문 KPI (GET /api/sales-orders/kpis/hq) ─ 지점 대시보드 SO 지표 ─────
const soKpiSchema = z.object({
  totalActiveCount: z.number(), // 진행 중인 SO
  pendingApprovalCount: z.number(), // 승인 대기
});
export type SoKpi = z.infer<typeof soKpiSchema>;

export function useSoKpis() {
  return useQuery({
    queryKey: ["dashboard", "so-kpis"],
    queryFn: async (): Promise<SoKpi> => {
      const { data } = await api.get("/sales-orders/kpis/hq");
      return soKpiSchema.parse(data);
    },
    staleTime: 60 * 1000,
  });
}

// ── mock: 백엔드 집계 엔드포인트 부재 (TODO 실연동) ───────────────────────────
// 부족 재고: 안전재고 미만 카운트 — /api/stocks condition에 안전재고 필터가 없어 집계 불가.
//   TODO: 인벤토리에 부족재고 카운트 엔드포인트 생기면 교체.
export const MOCK_LOW_STOCK = 317;

// 최근 7일 활동(입고/출고/조정): 집계 엔드포인트 없음(raw movement만).
//   TODO: /api/stock-movements 집계 엔드포인트 생기면 교체.
export interface DailyActivity {
  day: string;
  inbound: number;
  outbound: number;
  adjust: number;
}
export const MOCK_ACTIVITY_7D: DailyActivity[] = [
  { day: "15", inbound: 90, outbound: 60, adjust: 12 },
  { day: "16", inbound: 95, outbound: 70, adjust: 18 },
  { day: "17", inbound: 100, outbound: 78, adjust: 14 },
  { day: "18", inbound: 110, outbound: 95, adjust: 22 },
  { day: "19", inbound: 85, outbound: 72, adjust: 16 },
  { day: "20", inbound: 102, outbound: 88, adjust: 28 },
  { day: "21", inbound: 98, outbound: 84, adjust: 20 },
];
export const MOCK_ACTIVITY_TOTAL = { inbound: 642, outbound: 530, adjust: 142, total: 1084 };
