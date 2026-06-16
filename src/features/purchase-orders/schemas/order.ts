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

export type Order = z.infer<typeof orderSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
