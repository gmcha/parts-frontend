import { z } from "zod";

export const orderStatusSchema = z.enum(["DRAFT", "CONFIRMED", "RECEIVED", "CANCELED"]);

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

export type Order = z.infer<typeof orderSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type OrderLineInput = z.infer<typeof orderLineInputSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
