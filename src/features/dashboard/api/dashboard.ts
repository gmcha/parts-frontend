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

// warehouseCode 주면 그 창고 한정 집계, 없으면 전체 창고 합산.
export function usePoStats(warehouseCode?: string) {
  return useQuery({
    queryKey: ["dashboard", "po-stats", warehouseCode ?? null],
    queryFn: async (): Promise<PoStats> => {
      const { data } = await api.get("/purchase-orders/stats", { params: { warehouseCode } });
      return poStatsSchema.parse(data);
    },
    staleTime: 60 * 1000,
    refetchOnMount: "always", // 다른 화면에서 처리(승인·입고 등) 후 대시보드로 돌아오면 항상 갱신
  });
}

// ── 구매 발주 통계 (GET /api/sales-orders/kpis/hq) ──────────────────────────
const soStatsSchema = z.object({
  totalActiveCount: z.number(), // 진행 중인 구매 PO
  pendingApprovalCount: z.number(), // 승인 대기 발주
  recentRejectedCount: z.number(), // 도착 예정 PO
});
export type SoStats = z.infer<typeof soStatsSchema>;

// warehouseCode 주면 그 창고 한정, 미지정·ALL이면 전 지점 전역 집계.
export function useSoStats(warehouseCode?: string) {
  return useQuery({
    queryKey: ["dashboard", "so-stats", warehouseCode ?? null],
    queryFn: async (): Promise<SoStats> => {
      const { data } = await api.get("/sales-orders/kpis/hq", { params: { warehouseCode } });
      return soStatsSchema.parse(data);
    },
    staleTime: 60 * 1000,
    refetchOnMount: "always", // 다른 화면에서 처리(승인·입고 등) 후 대시보드로 돌아오면 항상 갱신
  });
}

// 관리자 통합 대시보드 지점 섹션: 창고(=tenancyCode) 선택 조회.
// warehouseCode를 주면 그 지점 기준, 없으면 호출자 소속(전 지점 합산은 백엔드 계약).
// 창고코드 == tenancyCode (userbackend data.sql: WH-BR-001 …) 이므로 그대로 전달한다.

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

// 대기일수(dday)를 소스 무관하게 숫자로 산출. PO는 waitDay(숫자), SO·지점은
// waitLabel("D+3"/"오늘") 문자열을 준다. 알 수 없는 형식이면 null.
function ddayOf(waitDay?: number, waitLabel?: string | null): number | null {
  if (waitDay != null) return waitDay;
  if (waitLabel == null) return null;
  const s = waitLabel.trim();
  if (s === "오늘") return 0;
  const m = s.match(/^D\s*\+\s*(\d+)$/i);
  return m ? Number(m[1]) : null;
}

// 응답 item → 공통 TodoItem. 대기 라벨/색을 통일한다:
//  D+0 → "오늘"(회색), D+양수 → "D+n"(빨강), "오늘" → 회색.
//  백엔드가 "D+0"이나 색(isDelayed)을 제각각 보내므로 dday로 재구성한다.
//  dday를 못 구한 라벨은 원본 유지(정보 손실 방지).
function mapTodoItem(c: z.infer<typeof todoItemApiSchema>): TodoItem {
  const dday = ddayOf(c.waitDay, c.waitLabel);
  return {
    requestNo: c.requestNo,
    branchName: c.branchName,
    itemSummary: c.itemSummary,
    quantity: c.quantity ?? null,
    waitLabel: dday != null ? (dday > 0 ? `D+${dday}` : "오늘") : (c.waitLabel ?? null),
    isDelayed: dday != null ? dday > 0 : (c.isDelayed ?? false),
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

// warehouseCode 주면 그 창고 한정, 없으면 전체 창고.
export function useHqTodos(tab: HqTodoTab, size = 8, warehouseCode?: string) {
  return useQuery({
    queryKey: ["dashboard", "hq-todos", tab, size, warehouseCode ?? null],
    queryFn: async (): Promise<HqTodos> => {
      const { data } = await api.get("/dashboard/hq/todos", {
        params: { tab, size, warehouseCode },
      });
      const p = hqTodosApiSchema.parse(data);
      return {
        items: p.todos.content.map(mapTodoItem),
        purchaseApprovalCount: p.purchaseApprovalCount,
        receivingPendingCount: p.receivingPendingCount,
      };
    },
    staleTime: 30 * 1000,
    refetchOnMount: "always", // 다른 화면에서 처리(승인·입고 등) 후 대시보드로 돌아오면 항상 갱신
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

// warehouseCode 주면 그 창고 한정, 미지정·ALL이면 전 지점 전역 집계.
export function useHqSalesTodos(size = 8, warehouseCode?: string) {
  return useQuery({
    queryKey: ["dashboard", "hq-sales-todos", size, warehouseCode ?? null],
    queryFn: async (): Promise<HqSalesTodos> => {
      const { data } = await api.get("/dashboard/hq/todos/sales", {
        params: { size, warehouseCode },
      });
      const p = hqSalesTodosApiSchema.parse(data);
      return {
        items: p.content.map(mapTodoItem),
        branchApprovalCount: p.branchApprovalCount,
      };
    },
    staleTime: 30 * 1000,
    refetchOnMount: "always", // 다른 화면에서 처리(승인·입고 등) 후 대시보드로 돌아오면 항상 갱신
  });
}

// ── 지점 할 일 (GET /api/dashboard/branch/todos) ──────────────────────────────
// BRANCH_*는 본인 소속, ADMIN은 warehouseCode로 지정 지점(없으면 400) 조회.
// 응답: 두 탭 카운트(pendingApprovalCount·delayedArrivalCount) + 요청 탭의 오프셋 페이지(content).
const branchTodosApiSchema = z.object({
  pendingApprovalCount: z.number(),
  delayedArrivalCount: z.number(),
  totalCount: z.number().optional(),
  content: z.array(todoItemApiSchema),
  totalElements: z.number().optional(),
});

export interface BranchTodos {
  items: TodoItem[];
  pendingApprovalCount: number;
  delayedArrivalCount: number;
  totalCount: number;
}

// enabled=false면 미발사 — ADMIN은 warehouseCode 확정 전 호출 금지(없으면 400).
export function useBranchTodos(
  tab: BranchTodoTab,
  size = 7,
  warehouseCode?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: ["dashboard", "branch-todos", tab, size, warehouseCode ?? null],
    queryFn: async (): Promise<BranchTodos> => {
      const { data } = await api.get("/dashboard/branch/todos", {
        params: { tab, size, warehouseCode },
      });
      const p = branchTodosApiSchema.parse(data);
      return {
        items: p.content.map(mapTodoItem),
        pendingApprovalCount: p.pendingApprovalCount,
        delayedArrivalCount: p.delayedArrivalCount,
        totalCount: p.totalCount ?? p.pendingApprovalCount + p.delayedArrivalCount,
      };
    },
    enabled,
    staleTime: 30 * 1000,
    refetchOnMount: "always", // 다른 화면에서 처리(승인·입고 등) 후 대시보드로 돌아오면 항상 갱신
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

export function useSoKpis(warehouseCode?: string) {
  return useQuery({
    queryKey: ["dashboard", "so-kpis", warehouseCode ?? null],
    queryFn: async (): Promise<SoKpi> => {
      const { data } = await api.get("/sales-orders/kpis/branches", {
        params: { warehouseCode },
      });
      return soKpiSchema.parse(data);
    },
    staleTime: 60 * 1000,
    refetchOnMount: "always", // 다른 화면에서 처리(승인·입고 등) 후 대시보드로 돌아오면 항상 갱신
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

// warehouseCode 주면 그 창고, scope(HQ/BRANCH) 주면 그 소속 전체 합산, 둘 다 없으면 actor 소속.
export function useActivitySummary(days = 7, warehouseCode?: string, scope?: "HQ" | "BRANCH") {
  return useQuery({
    queryKey: ["dashboard", "activity-summary", days, warehouseCode ?? null, scope ?? null],
    queryFn: async (): Promise<DailyActivitySummary> => {
      const { data } = await api.get("/activities/summary/daily", {
        params: { days, warehouseCode, scope },
      });
      return dailyActivitySchema.parse(data);
    },
    staleTime: 60 * 1000,
    refetchOnMount: "always", // 다른 화면에서 처리(승인·입고 등) 후 대시보드로 돌아오면 항상 갱신
  });
}

// ActivityBars 입력 타입. useActivitySummary 응답(days[])을 이 형태로 매핑해 넘긴다.
export interface DailyActivity {
  date: string; // YYYY-MM-DD (툴팁 헤더용)
  day: string; // DD (x축 라벨)
  inbound: number;
  outbound: number;
  adjust: number;
}

// 로딩 중 blur용 스켈레톤 막대 (실데이터 아님, 시각 placeholder).
const ACTIVITY_SKELETON: DailyActivity[] = Array.from({ length: 7 }, (_, i) => ({
  date: "",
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
      date: d.date,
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
