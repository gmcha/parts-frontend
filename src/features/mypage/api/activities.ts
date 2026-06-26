import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/axios";

const activityItemSchema = z.object({
  activityId: z.string(),
  itemId: z.number().nullable(),
  itemSku: z.string().nullable(),
  itemName: z.string().nullable(),
  quantity: z.number().nullable(),
});

/** /activities/me 는 문서(targetCode)+action 단위로 묶인 그룹을 반환한다. */
const activitySchema = z.object({
  action: z.string(),
  category: z.string(),
  targetCode: z.string().nullable(),
  actorEmployeeNumber: z.string(),
  actorName: z.string(),
  tenancyType: z.string(),
  tenancyCode: z.string(),
  totalQuantity: z.number().nullable(),
  createdAt: z.string(),
  items: z.array(activityItemSchema),
});

const cursorPageSchema = z.object({
  content: z.array(activitySchema),
  nextCursor: z.string().nullable(),
  hasNext: z.boolean(),
});

export type Activity = z.infer<typeof activitySchema>;

/** ActivityAction → 한글 라벨. */
export const ACTION_LABEL: Record<string, string> = {
  PO_CREATE: "발주 생성",
  PO_UPDATE: "발주 수정",
  PO_CONFIRM: "발주 확정",
  PO_CANCEL: "발주 취소",
  PO_REJECT: "발주 거절",
  SO_CREATE: "구매 주문 생성",
  SO_UPDATE: "구매 주문 수정",
  SO_APPROVE: "구매 주문 승인",
  SO_REJECT: "구매 주문 반려",
  SO_SUBMIT: "구매 주문 제출",
  SO_CANCEL: "구매 주문 취소",
  HQ_RECEIVE: "입고",
  HQ_ISSUE: "출고",
  GR_RECEIVE: "입고",
  GI_ISSUE: "출고",
  VENDOR_CREATE: "공급사 등록",
  VENDOR_UPDATE: "공급사 수정",
  VENDOR_ACTIVATE: "공급사 활성",
  VENDOR_DEACTIVATE: "공급사 비활성",
  TENANCY_CHANGE: "소속 변경",
  // Inventory 소관 액션(합의 표 외) — raw enum 노출 방지용 라벨.
  STOCK_CONSUME: "출고",
  STOCK_BRANCH_INBOUND: "입고",
  STOCK_ADJUST: "재고 조정",
  WAREHOUSE_CREATE: "창고 등록",
  WAREHOUSE_ACTIVATE: "창고 활성",
  WAREHOUSE_DEACTIVATE: "창고 비활성",
};

/** category별 배지 색. */
export const CATEGORY_BADGE: Record<string, string> = {
  PO: "bg-blue-50 text-blue-700",
  SO: "bg-violet-50 text-violet-700",
  INBOUND: "bg-emerald-50 text-emerald-700",
  OUTBOUND: "bg-amber-50 text-amber-700",
  VENDOR: "bg-slate-100 text-slate-700",
  USER: "bg-slate-100 text-slate-700",
  STOCK: "bg-slate-100 text-slate-700",
  WAREHOUSE: "bg-slate-100 text-slate-700",
};

/**
 * category → 한글 라벨 (구분 필터·표시용). 백엔드 ActivityCategory 전체를 담으며
 * CATEGORY_BADGE와 같은 키 집합을 유지한다(둘 중 하나만 늘면 드리프트).
 */
export const CATEGORY_LABEL: Record<string, string> = {
  PO: "구매 발주",
  SO: "구매 주문",
  INBOUND: "입고",
  OUTBOUND: "출고",
  STOCK: "재고 조정",
  VENDOR: "공급사",
  WAREHOUSE: "창고",
  USER: "사용자",
};

/**
 * tenancy별 노출할 작업 구분 — 본인이 생성 가능한 ActivityCategory만 보여 빈 필터를 줄인다.
 * 지점: 구매 주문(SO)·입고(지점입고)·출고(소비)만. 재고 조정·창고·발주·공급사·사용자는 본사/관리자 권한.
 *   (근거: Inventory StockController @PreAuthorize — adjust=HQ_MANAGER/ADMIN, consume/branch-inbound=BRANCH_*)
 * 본사·관리자: 전체.
 */
export const HQ_CATEGORIES = [
  "PO",
  "SO",
  "INBOUND",
  "OUTBOUND",
  "STOCK",
  "VENDOR",
  "WAREHOUSE",
  "USER",
];
export const BRANCH_CATEGORIES = ["SO", "INBOUND", "OUTBOUND"];

/**
 * 활동 → 도메인 상세 라우트. 작업/문서 번호에 맞는 실제 상세 페이지로 딥링크한다.
 * 전용 상세가 없는 종류(재고 조정 멱등키·지점 소비 WO·소속 변경 등)는 null → 호출자가 일반 활동 상세로 폴백.
 * SO(구매 주문)는 보는 사람 흐름에 맞춰: 지점=구매 요청(/purchase-orders/requests), 본사·관리자=판매 주문(/sales-orders).
 */
export function activityDetailPath(a: Activity, isBranch: boolean): string | null {
  const code = a.targetCode;
  if (!code) return null;
  const soPath = isBranch ? `/purchase-orders/requests/${code}` : `/sales-orders/${code}`;
  switch (a.category) {
    case "PO":
      return `/purchase-orders/${code}`;
    case "SO":
      return soPath;
    case "VENDOR":
      return `/vendors/${code}`;
    case "WAREHOUSE":
      return `/warehouses/${code}`;
    case "INBOUND":
      // HQ_RECEIVE=PO 본사입고(PO번호)→발주 상세. GR_RECEIVE=SO 지점배송수령(SO번호)→SO 상세.
      // STOCK_BRANCH_INBOUND은 targetCode가 작업번호(WO)/멱등키라 전용 상세 없음 → 폴백.
      if (a.action === "HQ_RECEIVE") return `/purchase-orders/${code}`;
      if (a.action === "STOCK_BRANCH_INBOUND") return null;
      return soPath;
    case "OUTBOUND":
      // STOCK_CONSUME=지점 소비(WO, 전용 상세 없음)→폴백, 그 외(HQ_ISSUE·GI_ISSUE)=SO번호
      return a.action === "STOCK_CONSUME" ? null : soPath;
    default:
      // STOCK(보정 멱등키)·USER(소속 변경) 등 전용 상세 없음
      return null;
  }
}

/** 나의 작업 이력 (최신순 커서 페이지). 마이페이지는 최근 size건만 본다. */
export function useMyActivities(size = 5) {
  return useQuery({
    queryKey: ["activities", "me", size],
    queryFn: async () => {
      const { data } = await api.get("/activities/me", { params: { size } });
      return cursorPageSchema.parse(data);
    },
    staleTime: 60 * 1000,
  });
}

export type ActivityHistoryFilter = {
  /** ActivityCategory(INBOUND/OUTBOUND/STOCK/PO/SO/...) — 미지정이면 전체 */
  category?: string;
  /** 작업번호·부품명/코드 부분일치 */
  q?: string;
  /** YYYY-MM-DD */
  from?: string;
  to?: string;
};

/** 나의 작업 이력 전체 페이지 — 필터 + "더 보기"(커서 무한 페이지). */
export function useMyActivityHistory(filter: ActivityHistoryFilter, size = 20) {
  return useInfiniteQuery({
    queryKey: ["activities", "me", "history", filter, size],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get("/activities/me", {
        params: {
          category: filter.category || undefined,
          q: filter.q?.trim() || undefined,
          from: filter.from || undefined,
          to: filter.to || undefined,
          cursor: pageParam,
          size,
        },
      });
      return cursorPageSchema.parse(data);
    },
    getNextPageParam: (last) => (last.hasNext ? (last.nextCursor ?? undefined) : undefined),
    staleTime: 30 * 1000,
  });
}

export type BranchActivityFilter = {
  /** ActivityCategory — 미지정이면 전체 */
  category?: string;
  /** 창고(소속) 코드 — ADMIN·HQ_MANAGER만 다른 창고 지정 가능(그 외는 백엔드가 자기 소속으로 강제) */
  warehouseCode?: string;
  /** HQ/BRANCH 통합(소속 유형 전체) — ADMIN·HQ_MANAGER만 */
  scope?: string;
  /** YYYY-MM-DD */
  from?: string;
  to?: string;
};

/**
 * 소속 전체 작업 이력 (지점/본사 매니저 + 관리자용) — 소속 구성원 전체의 작업을 커서 무한 페이지로.
 * 백엔드 /activities/branch는 호출자 소속으로 스코프되며, ADMIN만 warehouseCode로 다른 지점 조회 가능. 검색(q)은 미지원.
 */
export function useBranchActivityHistory(filter: BranchActivityFilter, size = 20, enabled = true) {
  return useInfiniteQuery({
    queryKey: ["activities", "branch", "history", filter, size],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get("/activities/branch", {
        params: {
          warehouseCode: filter.warehouseCode || undefined,
          scope: filter.scope || undefined,
          category: filter.category || undefined,
          from: filter.from || undefined,
          to: filter.to || undefined,
          cursor: pageParam,
          size,
        },
      });
      return cursorPageSchema.parse(data);
    },
    getNextPageParam: (last) => (last.hasNext ? (last.nextCursor ?? undefined) : undefined),
    enabled,
    staleTime: 30 * 1000,
  });
}

/** ISO(타임존 포함) → KST 'YYYY-MM-DD HH:mm'. sv-SE 로케일이 ISO 포맷이라 변환이 깔끔하다(마이페이지 위젯의 UTC 슬라이스 버그 회피). */
export function fmtKst(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace("T", " ");
  return d.toLocaleString("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
