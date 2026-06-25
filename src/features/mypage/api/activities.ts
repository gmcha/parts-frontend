import { useQuery } from "@tanstack/react-query";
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

/** 내 작업 이력 (최신순 커서 페이지). 마이페이지는 최근 size건만 본다. */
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
