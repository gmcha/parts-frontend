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

// ── 구매 발주 통계 (GET /api/sales-orders/kpis/hq) ──────────────────────────
const soStatsSchema = z.object({
  totalActiveCount: z.number(), // 진행 중인 구매 PO
  pendingApprovalCount: z.number(), // 승인 대기 발주
  recentRejectedCount: z.number(), // 도착 예정 PO
});
export type SoStats = z.infer<typeof soStatsSchema>;

export function useSoStats() {
  return useQuery({
    queryKey: ["dashboard", "so-stats"],
    queryFn: async (): Promise<SoStats> => {
      const { data } = await api.get("/sales-orders/kpis/hq");
      return soStatsSchema.parse(data);
    },
    staleTime: 60 * 1000,
  });
}

// ── 할 일 (GET /api/dashboard/hq/todos · /todos/sales · /branch/todos) ────────
// 소스별로 응답 봉투(envelope)가 다르다:
//  - 본사 PO  : { purchaseApprovalCount, receivingPendingCount, todos:{ content:[…] } } — 두 탭 카운트 동봉
//  - 본사 SO  : { branchApprovalCount, content:[…] }                                    — 카운트 top-level
//  - 지점     : { content:[…], totalElements }                                          — 카운트 없음
// 탭 enum이 역할별로 다르다 (백엔드 계약).
export type HqTodoTab = "PURCHASE_APPROVAL" | "RECEIVING_PENDING";
export type BranchTodoTab = "PENDING_APPROVAL" | "DELAYED_ARRIVAL";

// 응답 item shape도 소스별로 다르다:
//  - 본사 PO    : { …, waitDay }                          (waitLabel/quantity/isDelayed 없음)
//  - 본사 SO·지점: { …, quantity, waitLabel, isDelayed }   (waitDay 없음)
// 모두 수용하고 mapTodoItem에서 공통 TodoItem으로 파생한다.
const todoItemApiSchema = z.object({
  requestNo: z.string(),
  branchName: z.string().nullable(),
  itemSummary: z.string(),
  waitDay: z.number().optional(),
  waitLabel: z.string().nullable().optional(),
  quantity: z.number().nullable().optional(),
  isDelayed: z.boolean().optional(),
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

// 응답 item → 공통 TodoItem. waitLabel 없으면 waitDay로 만든다(0=오늘, 그 외 D+n).
function mapTodoItem(c: z.infer<typeof todoItemApiSchema>): TodoItem {
  return {
    requestNo: c.requestNo,
    branchName: c.branchName,
    itemSummary: c.itemSummary,
    quantity: c.quantity ?? null,
    waitLabel:
      c.waitLabel ?? (c.waitDay != null ? (c.waitDay > 0 ? `D+${c.waitDay}` : "오늘") : null),
    isDelayed: c.isDelayed ?? (c.waitDay != null ? c.waitDay > 0 : false),
  };
}

// ── 본사 PO 할 일 (GET /api/dashboard/hq/todos) — 구매 승인·입고 처리 탭 ────────
// 한 번의 호출로 요청 탭의 목록 + 두 탭 전체 카운트를 함께 받는다.
const hqTodosApiSchema = z.object({
  purchaseApprovalCount: z.number(),
  receivingPendingCount: z.number(),
  todos: z.object({
    content: z.array(todoItemApiSchema),
    totalElements: z.number().optional(),
  }),
});

export interface HqTodos {
  items: TodoItem[];
  purchaseApprovalCount: number;
  receivingPendingCount: number;
}

export function useHqTodos(tab: HqTodoTab, size = 8) {
  return useQuery({
    queryKey: ["dashboard", "hq-todos", tab, size],
    queryFn: async (): Promise<HqTodos> => {
      const { data } = await api.get("/dashboard/hq/todos", { params: { tab, size } });
      const p = hqTodosApiSchema.parse(data);
      return {
        items: p.todos.content.map(mapTodoItem),
        purchaseApprovalCount: p.purchaseApprovalCount,
        receivingPendingCount: p.receivingPendingCount,
      };
    },
    staleTime: 30 * 1000,
  });
}

// ── 본사 SO 할 일 (GET /api/dashboard/hq/todos/sales) — 판매 승인 탭 ───────────
// 전 지점 판매(SO) 승인 대기(REQUESTED) 목록 + 카운트(branchApprovalCount).
const hqSalesTodosApiSchema = z.object({
  branchApprovalCount: z.number(),
  content: z.array(todoItemApiSchema),
  totalElements: z.number().optional(),
});

export interface HqSalesTodos {
  items: TodoItem[];
  branchApprovalCount: number;
}

export function useHqSalesTodos(size = 8) {
  return useQuery({
    queryKey: ["dashboard", "hq-sales-todos", size],
    queryFn: async (): Promise<HqSalesTodos> => {
      const { data } = await api.get("/dashboard/hq/todos/sales", { params: { size } });
      const p = hqSalesTodosApiSchema.parse(data);
      return {
        items: p.content.map(mapTodoItem),
        branchApprovalCount: p.branchApprovalCount,
      };
    },
    staleTime: 30 * 1000,
  });
}

// ── 지점 할 일 (GET /api/dashboard/branch/todos) — 요청자 소속 지점 한정 ────────
const branchTodosApiSchema = z.object({
  content: z.array(todoItemApiSchema),
  totalElements: z.number().optional(),
  totalCount: z.number().optional(),
});

export function useBranchTodos(tab: BranchTodoTab, size = 7) {
  return useQuery({
    queryKey: ["dashboard", "branch-todos", tab, size],
    queryFn: async (): Promise<Todos> => {
      const { data } = await api.get("/dashboard/branch/todos", { params: { tab, size } });
      const p = branchTodosApiSchema.parse(data);
      return {
        totalCount: p.totalElements ?? p.totalCount ?? p.content.length,
        items: p.content.map(mapTodoItem),
      };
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
// 본사 입고/출고는 HQ_RECEIVE(INBOUND)·HQ_ISSUE(OUTBOUND) 액션으로 잡힌다.
// 조정(adjust)은 STOCK_ADJUST(STOCK) 건수 — 인벤토리가 조정 시 활동 기록을 남긴 만큼만 집계(미기록이면 0).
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
