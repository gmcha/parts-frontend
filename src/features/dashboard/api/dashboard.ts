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

// ── 최근 N일 활동 집계 (GET /api/activities/summary/daily) — userbackend(8081) ──
// actor 소속(tenancyCode) 단위 일별 입고/출고/조정 건수. 본사·지점 공용.
// 조정(adjust)은 현재 백엔드 ActivityCategory에 없어 항상 0 (인벤토리 서비스 소관).
const dailyActivitySchema = z.object({
  days: z.array(
    z.object({
      date: z.string(), // YYYY-MM-DD
      inbound: z.number(),
      outbound: z.number(),
      adjust: z.number(),
    }),
  ),
  inbound: z.number(),
  outbound: z.number(),
  adjust: z.number(),
  total: z.number(),
});
export type DailyActivitySummary = z.infer<typeof dailyActivitySchema>;

export function useActivitySummary(days = 7) {
  return useQuery({
    queryKey: ["dashboard", "activity-summary", days],
    queryFn: async (): Promise<DailyActivitySummary> => {
      const { data } = await api.get("/activities/summary/daily", { params: { days } });
      return dailyActivitySchema.parse(data);
    },
    staleTime: 60 * 1000,
  });
}

// ── mock: 백엔드 집계 엔드포인트 부재 (TODO 실연동) ───────────────────────────
// 부족 재고: 안전재고 미만 카운트 — /api/stocks condition에 안전재고 필터가 없어 집계 불가.
//   TODO: 인벤토리에 부족재고 카운트 엔드포인트 생기면 교체.
export const MOCK_LOW_STOCK = 317;

// ActivityBars 입력 타입. useActivitySummary 응답(days[])을 이 형태로 매핑해 넘긴다.
export interface DailyActivity {
  day: string;
  inbound: number;
  outbound: number;
  adjust: number;
}

// 로딩 중 blur용 스켈레톤 막대 (실데이터 아님, 시각 placeholder).
const ACTIVITY_SKELETON: DailyActivity[] = Array.from({ length: 7 }, (_, i) => ({
  day: String(i + 1),
  inbound: 60,
  outbound: 45,
  adjust: 0,
}));

/** useActivitySummary 결과 → ActivityBars props. 로딩/미응답이면 스켈레톤. */
export function activityBarsProps(summary: DailyActivitySummary | undefined, loading: boolean) {
  if (loading || !summary) {
    return {
      data: ACTIVITY_SKELETON,
      total: { inbound: 0, outbound: 0, adjust: 0, total: 0 },
    };
  }
  return {
    data: summary.days.map((d) => ({
      day: d.date.slice(8, 10), // YYYY-MM-DD → DD
      inbound: d.inbound,
      outbound: d.outbound,
      adjust: d.adjust,
    })),
    total: {
      inbound: summary.inbound,
      outbound: summary.outbound,
      adjust: summary.adjust,
      total: summary.total,
    },
  };
}
