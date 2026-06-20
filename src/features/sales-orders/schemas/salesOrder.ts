import { z } from "zod";

export const salesOrderStatusSchema = z.enum([
  "DRAFT", // 임시저장 (지점 작성 중)
  "REQUESTED", // 요청 제출됨 → 본사 승인 대기
  "SHIPPED", // 본사 출고 → 도착 대기
  "DELIVERED", // 도착 완료
  "REJECTED", // 본사 반려
  "CANCELED", // 지점 취소
]);

export const SALES_ORDER_STATUS_LABEL: Record<z.infer<typeof salesOrderStatusSchema>, string> = {
  DRAFT: "임시저장",
  REQUESTED: "승인 대기",
  SHIPPED: "출고",
  DELIVERED: "도착 완료",
  REJECTED: "반려",
  CANCELED: "취소",
};

/** 현재고 수준 — 현재고 vs 안전재고 상태 표시용 (인벤토리 도메인 확정 전 임시) */
export const stockLevelSchema = z.enum(["SHORTAGE", "LOW", "NORMAL"]);

/** 지점 발주 요청 목록 행 (서버 응답 모양) */
export const salesOrderSchema = z.object({
  id: z.string(),
  reqNo: z.string(), // REQ-2026-0512
  requestedAt: z.string(), // 요청일 (YYYY-MM-DD HH:mm)
  lineCount: z.number(), // 품목 수(라인 수)
  totalQty: z.number(), // 총 요청 수량
  unit: z.string(), // 대표 단위 (EA 등)
  status: salesOrderStatusSchema,
});

/** 입력 폼 - 요청 라인 (선택 시 현재고/안전재고는 인벤토리에서 스냅샷) */
export const salesOrderLineInputSchema = z.object({
  partId: z.string().min(1, "부품을 선택하세요"),
  partCode: z.string(),
  partName: z.string(),
  unit: z.string(),
  qty: z.number().int().positive("요청 수량을 입력하세요"),
  currentStock: z.number(),
  safetyStock: z.number(),
  stockLevel: stockLevelSchema,
});

/** 입력 폼 - 지점 발주 요청 (요청 지점은 세션에서 결정되므로 입력에 없음) */
export const salesOrderInputSchema = z.object({
  memo: z.string().optional(),
  lines: z.array(salesOrderLineInputSchema).min(1, "요청 품목을 1개 이상 추가하세요"),
});

/** 지점 발주 요청 상세 (수정 프리필용) */
export const salesOrderDetailSchema = z.object({
  id: z.string(),
  reqNo: z.string(),
  status: salesOrderStatusSchema,
  branchCode: z.string(),
  memo: z.string().nullable(),
  requestedAt: z.string(),
  lines: z.array(salesOrderLineInputSchema),
});

export type SalesOrderStatus = z.infer<typeof salesOrderStatusSchema>;
export type StockLevel = z.infer<typeof stockLevelSchema>;
export type SalesOrder = z.infer<typeof salesOrderSchema>;
export type SalesOrderLineInput = z.infer<typeof salesOrderLineInputSchema>;
export type SalesOrderInput = z.infer<typeof salesOrderInputSchema>;
export type SalesOrderDetail = z.infer<typeof salesOrderDetailSchema>;
