import { z } from "zod";

// 발주 상태 — 단순화 흐름: DRAFT → REQUESTED → SHIPPED → DELIVERED (+ 거절/취소)
// APPROVED는 백엔드에서 제거 예정이나 시드에 남아있을 수 있어 파싱·표시를 위해 유지한다.
export const salesOrderStatusSchema = z.enum([
  "DRAFT",
  "REQUESTED",
  "APPROVED",
  "SHIPPED",
  "DELIVERED",
  "REJECTED",
  "CANCELED",
]);

export const SALES_ORDER_STATUS_LABEL: Record<z.infer<typeof salesOrderStatusSchema>, string> = {
  DRAFT: "임시저장",
  REQUESTED: "승인 대기",
  APPROVED: "승인됨",
  SHIPPED: "출고",
  DELIVERED: "도착 완료",
  REJECTED: "반려",
  CANCELED: "취소",
};

/** 현재고 수준 — 현재고 vs 안전재고 표시용 (현재고/안전재고로 산출) */
export const stockLevelSchema = z.enum(["SHORTAGE", "LOW", "NORMAL"]);

/** 발주 요청 목록 행 (GET /sales-orders content[] 에서 화면이 쓰는 필드) */
export const salesOrderSchema = z.object({
  soNumber: z.string(), // 발주번호
  requestedAt: z.string(), // 요청일 (YYYY-MM-DD)
  lineCount: z.number(), // 품목 수
  totalQty: z.number(), // 총 요청 수량
  status: salesOrderStatusSchema,
});

/** 입력 폼 - 요청 라인. sku를 식별자로 쓰고, 재고는 폼 BFF에서 보강한다. */
export const salesOrderLineInputSchema = z.object({
  sku: z.string().min(1, "부품을 선택하세요"),
  name: z.string(),
  unit: z.string(),
  qty: z.number().int().positive("요청 수량을 입력하세요"),
  currentStock: z.number().nullable(), // 재고 미취급 창고면 null
  safetyStock: z.number().nullable(),
  stockLevel: stockLevelSchema.nullable(),
});

/** 입력 폼 - 발주 요청 (출고창고는 서버가 내 소속으로 결정하므로 입력에 없음) */
export const salesOrderInputSchema = z.object({
  note: z.string().optional(),
  lines: z.array(salesOrderLineInputSchema).min(1, "요청 품목을 1개 이상 추가하세요"),
});

export type SalesOrderStatus = z.infer<typeof salesOrderStatusSchema>;
export type StockLevel = z.infer<typeof stockLevelSchema>;
export type SalesOrder = z.infer<typeof salesOrderSchema>;
export type SalesOrderLineInput = z.infer<typeof salesOrderLineInputSchema>;
export type SalesOrderInput = z.infer<typeof salesOrderInputSchema>;
