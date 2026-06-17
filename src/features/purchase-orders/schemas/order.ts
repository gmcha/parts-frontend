import { z } from "zod";

export const orderStatusSchema = z.enum(["DRAFT", "CONFIRMED", "RECEIVED", "CANCELED"]);

export const ORDER_STATUS_LABEL: Record<z.infer<typeof orderStatusSchema>, string> = {
  DRAFT: "발주 준비",
  CONFIRMED: "출고",
  RECEIVED: "입고",
  CANCELED: "취소",
};

/** 구매 발주(PO) 목록 행 (서버 응답 모양) */
export const orderSchema = z.object({
  id: z.string(),
  poNo: z.string(), // PO-2026-0414
  vendorName: z.string(),
  vendorCode: z.string(), // SUP-014
  orderedAt: z.string(), // 발주일 (YYYY-MM-DD)
  expectedAt: z.string().nullable(), // 도착 예정일
  lineCount: z.number(), // 품목 수량(라인 수)
  totalQty: z.number(), // 총 수량
  unit: z.string(), // 총 수량 단위 (EA 등)
  totalAmount: z.number(), // 총 금액
  status: orderStatusSchema,
  createdAt: z.string(), // 생성일
  updatedAt: z.string(), // 수정일
});

/** 등록 폼 - 주문 라인 */
export const orderLineInputSchema = z.object({
  partId: z.string().min(1, "부품을 선택하세요"),
  partCode: z.string(),
  partName: z.string(),
  unit: z.string(),
  qty: z.number().int().positive("수량을 입력하세요"),
  unitPrice: z.number().nonnegative(),
});

/** 등록 폼 - 구매 발주 입력 */
export const createOrderSchema = z.object({
  vendorId: z.string().min(1, "공급사를 선택하세요"),
  expectedAt: z.string().min(1, "도착 예정일을 선택하세요"),
  warehouseId: z.string().min(1, "납품 창고를 선택하세요"),
  memo: z.string().optional(),
  lines: z.array(orderLineInputSchema).min(1, "주문 품목을 1개 이상 추가하세요"),
});

/** 라인 입고 상태 */
export const lineStatusSchema = z.enum(["WAITING", "PARTIAL", "COMPLETED"]);

/** 상세 - 주문 라인 (입고 수량 포함) */
export const orderLineSchema = z.object({
  partCode: z.string(),
  partName: z.string(),
  unit: z.string(),
  orderedQty: z.number(),
  receivedQty: z.number(),
  unitPrice: z.number(),
  amount: z.number(),
  status: lineStatusSchema,
});

/** 상세 - 변경 이력 */
export const orderHistorySchema = z.object({
  id: z.string(),
  status: orderStatusSchema,
  at: z.string(),
  by: z.string(),
  byRole: z.string(),
  message: z.string(),
});

/** 구매 발주 상세 (서버 응답 모양) */
export const orderDetailSchema = z.object({
  id: z.string(),
  poNo: z.string(),
  status: orderStatusSchema,
  vendorName: z.string(),
  vendorCode: z.string(),
  warehouseName: z.string(),
  warehouseCode: z.string(),
  memo: z.string().nullable(), // 비고/메모 (수정 시 프리필)
  createdAt: z.string(),
  expectedAt: z.string().nullable(),
  receivedAt: z.string().nullable(), // 입고 완료일 (status === "RECEIVED"일 때)
  author: z.string(), // 작성자 이름
  authorCode: z.string(), // 작성자 식별자(사번)
  confirmer: z.string().nullable(), // 확정자 이름
  confirmerCode: z.string().nullable(), // 확정자 식별자(사번)
  totalAmount: z.number(),
  lastModifiedAt: z.string(),
  lines: z.array(orderLineSchema),
  history: z.array(orderHistorySchema),
});

export type Order = z.infer<typeof orderSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type LineStatus = z.infer<typeof lineStatusSchema>;
export type OrderLine = z.infer<typeof orderLineSchema>;
export type OrderHistory = z.infer<typeof orderHistorySchema>;
export type OrderDetail = z.infer<typeof orderDetailSchema>;
export type OrderLineInput = z.infer<typeof orderLineInputSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
