import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/axios";

// ── 구매 발주 통계 (GET /api/purchase-orders/stats) ──────────────────────────
const poStatsSchema = z.object({
  activeCount: z.number(), // 진행 중인 구매 PO
  pendingCount: z.number(), // 승인 대기 발주
  expectedArrivalCount: z.number(), // 도착 예정 PO
  rejectedCount: z.number(),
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

// ── 할 일 (GET /api/dashboard/{hq|branch}/todos) ─────────────────────────────
// 응답은 페이지네이션: { content:[{requestNo, branchName, itemSummary, waitDay}], totalElements, … }
// 탭별 카운트는 응답에 없어, 현재 탭의 totalElements를 그 탭 카운트로 쓴다(다른 탭은 별도 조회 전 0).
// 탭 enum이 역할별로 다르다 (백엔드 계약).
export type HqTodoTab = "PURCHASE_APPROVAL" | "RECEIVING_PENDING";
export type BranchTodoTab = "PENDING_APPROVAL" | "DELAYED_ARRIVAL";

// 본사·지점 응답 item shape가 다르다:
//  - 본사: { …, waitDay }                         (waitLabel/quantity/isDelayed 없음)
//  - 지점: { …, quantity, waitLabel, isDelayed }   (waitDay 없음)
// 둘 다 수용하고 아래 mapTodos에서 공통 TodoItem으로 파생한다.
const todosApiSchema = z.object({
  content: z.array(
    z.object({
      requestNo: z.string(),
      branchName: z.string().nullable(),
      itemSummary: z.string(),
      waitDay: z.number().optional(),
      waitLabel: z.string().nullable().optional(),
      quantity: z.number().nullable().optional(),
      isDelayed: z.boolean().optional(),
    }),
  ),
  totalElements: z.number().optional(),
  totalCount: z.number().optional(),
});

export interface TodoItem {
  requestNo: string;
  branchName: string | null;
  itemSummary: string;
  quantity: number | null;
  waitLabel: string | null;
  isDelayed: boolean;
}
export interface Todos {
  totalCount: number;
  items: TodoItem[];
}

// 응답 → 공통 TodoItem. waitLabel 없으면 waitDay로 만든다(0=오늘, 그 외 D+n).
function mapTodos(raw: unknown): Todos {
  const p = todosApiSchema.parse(raw);
  const items: TodoItem[] = p.content.map((c) => ({
    requestNo: c.requestNo,
    branchName: c.branchName,
    itemSummary: c.itemSummary,
    quantity: c.quantity ?? null,
    waitLabel:
      c.waitLabel ?? (c.waitDay != null ? (c.waitDay > 0 ? `D+${c.waitDay}` : "오늘") : null),
    isDelayed: c.isDelayed ?? (c.waitDay != null ? c.waitDay > 0 : false),
  }));
  return { totalCount: p.totalElements ?? p.totalCount ?? p.content.length, items };
}

export function useHqTodos(tab: HqTodoTab, size = 8) {
  return useQuery({
    queryKey: ["dashboard", "hq-todos", tab, size],
    queryFn: async (): Promise<Todos> => {
      const { data } = await api.get("/dashboard/hq/todos", { params: { tab, size } });
      return mapTodos(data);
    },
    staleTime: 30 * 1000,
  });
}

// ── 지점 할 일 (GET /api/dashboard/branch/todos) — 요청자 소속 지점 한정 ────────
export function useBranchTodos(tab: BranchTodoTab, size = 7) {
  return useQuery({
    queryKey: ["dashboard", "branch-todos", tab, size],
    queryFn: async (): Promise<Todos> => {
      const { data } = await api.get("/dashboard/branch/todos", { params: { tab, size } });
      return mapTodos(data);
    },
    staleTime: 30 * 1000,
  });
}

// ── 판매 주문 KPI (GET /api/sales-orders/kpis/hq) ─ 지점 대시보드 SO 지표 ─────
const soKpiSchema = z.object({
  pendingArrivalCount: z.number(),
  pendingBranchApprovalCount: z.number(),
  pendingHqApprovalCount: z.number(),
  recentReceivedCount: z.number(),
  totalActiveCount: z.number(),
});
export type SoKpi = z.infer<typeof soKpiSchema>;

export function useSoKpis() {
  return useQuery({
    queryKey: ["dashboard", "so-kpis"],
    queryFn: async (): Promise<SoKpi> => {
      const { data } = await api.get("/sales-orders/kpis/branches");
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
