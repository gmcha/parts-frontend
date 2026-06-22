import { z } from "zod";

/**
 * 재고(Stock) 스키마 — inventory-backend 계약 기준(SSOT).
 * 응답: StockResponse / StockDetailResponse / StockSummaryResponse / StockStatusCountResponse
 * 입력: StockAdjustRequest / StockSafetyStockUpdateRequest
 */

// 재고 상태 — 백엔드 StockStatus enum과 1:1 (NORMAL=정상, SHORTAGE=부족, NONE=품절)
export const stockStatusSchema = z.enum(["NORMAL", "SHORTAGE", "NONE"]);

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  NORMAL: "정상",
  SHORTAGE: "부족",
  NONE: "품절",
};

/** 재고 목록 행 (StockResponse) — 창고별 SKU 한 줄 */
export const stockListItemSchema = z.object({
  id: z.number(),
  sku: z.string(), // HMC-EN-00214
  itemName: z.string(),
  warehouseCode: z.string(),
  warehouseName: z.string(),
  currentStock: z.number(),
  reserved: z.number(), // 예약(출고 대기)
  availableStock: z.number(), // 가용 = 현재고 - 예약
  safetyStock: z.number(),
  status: stockStatusSchema,
  location: z.string().nullable(), // 창고 내 위치(없을 수 있음)
});

/** 재고 상세 (StockDetailResponse) — 목록 행 + 분류 + 타임스탬프 */
export const stockDetailSchema = stockListItemSchema.extend({
  category: z.string().nullable(),
  createdAt: z.string(), // OffsetDateTime
  updatedAt: z.string(), // OffsetDateTime — 마지막 변동 시각
});

/** 특정 sku의 전 창고 재고 요약 (StockSummaryResponse) — 상세 패널 상단 카드용 */
export const stockSummarySchema = z.object({
  sku: z.string(),
  totalStock: z.number(), // 총 현재고
  warehouseCount: z.number(), // 보유 창고 수
  shortageWarehouses: z.number(), // 부족(SHORTAGE+NONE) 창고 수
});

/** 재고 상태 집계 (StockStatusCountResponse) — 재고 조회 상단 카드용 */
export const stockStatusCountSchema = z.object({
  total: z.number(), // 총 SKU
  normal: z.number(),
  shortage: z.number(), // 부족 재고
  none: z.number(), // 품절 재고
});

/**
 * 재고 조정 입력 (StockAdjustRequest) — 실측 수량(절대값)으로 현재고를 맞춘다.
 * 모달의 증가/감소/설정/실사보정 4유형은 화면에서 actualQuantity로 환산해 전송한다.
 */
export const adjustStockSchema = z.object({
  stockId: z.number(),
  actualQuantity: z.number().int().min(0, "실사 수량은 0 이상이어야 합니다"),
  reason: z
    .string()
    .min(1, "조정 사유를 입력하세요")
    .max(200, "조정 사유는 200자 이내로 입력하세요"),
});

/** 안전재고 수정 입력 (StockSafetyStockUpdateRequest) */
export const updateSafetyStockSchema = z.object({
  safetyStock: z.number().int().min(0, "안전재고는 0 이상이어야 합니다"),
});

export type StockStatus = z.infer<typeof stockStatusSchema>;
export type StockListItem = z.infer<typeof stockListItemSchema>;
export type StockDetail = z.infer<typeof stockDetailSchema>;
export type StockSummary = z.infer<typeof stockSummarySchema>;
export type StockStatusCount = z.infer<typeof stockStatusCountSchema>;
export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type UpdateSafetyStockInput = z.infer<typeof updateSafetyStockSchema>;
