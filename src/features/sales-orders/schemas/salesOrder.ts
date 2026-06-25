import { z } from "zod";

// 주문 상태 — 단순화 흐름: DRAFT → REQUESTED → SHIPPED → DELIVERED (+ 거절/취소)
export const salesOrderStatusSchema = z.enum([
  "DRAFT",
  "REQUESTED",
  "SHIPPED",
  "DELIVERED",
  "REJECTED",
  "CANCELED",
]);

// 흐름에서는 빠졌지만(스키마 enum 제외), 레거시 데이터 표시를 위해 APPROVED 라벨은 유지한다.
export const SALES_ORDER_STATUS_LABEL: Record<
  z.infer<typeof salesOrderStatusSchema> | "APPROVED",
  string
> = {
  DRAFT: "지점 승인 대기",
  REQUESTED: "본사 승인 대기",
  APPROVED: "승인됨",
  SHIPPED: "출고 완료",
  DELIVERED: "입고 완료",
  REJECTED: "본사 승인 거절",
  CANCELED: "취소",
};

/**
 * 재고 수준 표시용 — 인벤토리 status(가용 기준) 우선, 없으면 현재고/안전재고로 산출.
 * NONE(품절)=가용 0, SHORTAGE(부족)=안전재고 미만, NORMAL(정상).
 */
export const stockLevelSchema = z.enum(["NONE", "SHORTAGE", "NORMAL"]);

/** 거절 사유 (백엔드 RejectCause enum) */
export const rejectCauseSchema = z.enum([
  "INSUFFICIENT_STOCK",
  "POLICY_VIOLATION",
  "DUPLICATE_REQUEST",
  "OTHER",
]);

export const REJECT_CAUSE_LABEL: Record<z.infer<typeof rejectCauseSchema>, string> = {
  INSUFFICIENT_STOCK: "재고 부족",
  POLICY_VIOLATION: "정책 위반",
  DUPLICATE_REQUEST: "중복 요청",
  OTHER: "기타",
};

/** 주문 목록 행 (GET /sales-orders content[] 에서 화면이 쓰는 필드) */
export const salesOrderSchema = z.object({
  soNumber: z.string(), // 주문번호
  warehouseName: z.string().nullable().default(null), // 요청 지점명 (본사 목록 표시용)
  warehouseCode: z.string().nullable().default(null), // 요청 지점 코드
  requesterName: z.string().nullable().default(null), // 요청자 (본사 목록 표시용)
  requestedAt: z.string(), // 요청일 (YYYY-MM-DD)
  lineCount: z.number(), // 품목 수
  totalQty: z.number(), // 총 요청 수량
  totalAmount: z.number().default(0), // 총 금액 (백엔드 미제공 시 0)
  status: salesOrderStatusSchema,
});

/** 입력 폼 - 요청 라인. sku를 식별자로 쓰고, 재고는 폼 BFF에서 보강한다. */
export const salesOrderLineInputSchema = z.object({
  sku: z.string().min(1, "부품을 선택하세요"),
  name: z.string(),
  unit: z.string(),
  qty: z.number().int().positive("요청 수량을 입력하세요"),
  unitPrice: z.number().nonnegative(), // 표시용(단가·금액). 제출 바디에는 포함되지 않음.
  currentStock: z.number().nullable(), // 재고 미취급 창고면 null
  safetyStock: z.number().nullable(),
  stockLevel: stockLevelSchema.nullable(),
});

/** 입력 폼 - 주문 (출고창고는 서버가 내 소속으로 결정하므로 입력에 없음) */
export const salesOrderInputSchema = z.object({
  note: z.string().optional(),
  lines: z.array(salesOrderLineInputSchema).min(1, "요청 품목을 1개 이상 추가하세요"),
});

export type SalesOrderStatus = z.infer<typeof salesOrderStatusSchema>;
export type StockLevel = z.infer<typeof stockLevelSchema>;
export type RejectCause = z.infer<typeof rejectCauseSchema>;
export type SalesOrder = z.infer<typeof salesOrderSchema>;
export type SalesOrderLineInput = z.infer<typeof salesOrderLineInputSchema>;
export type SalesOrderInput = z.infer<typeof salesOrderInputSchema>;
