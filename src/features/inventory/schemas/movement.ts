import { z } from "zod";

/**
 * 재고 이동 이력(StockMovement) 스키마 — inventory-backend 계약 기준(SSOT).
 * 응답: MovementResponse / MovementPageResponse
 * (담당자 executedBy/executedName은 백엔드 엔티티엔 있으나 DTO 미노출 + 이번 범위 제외 — docs A1/D1)
 */

// 이동 유형 — 백엔드 MovementType enum과 1:1
export const movementTypeSchema = z.enum([
  "OPENING", // 기초재고
  "INBOUND", // 발주 입고
  "OUTBOUND", // 출고
  "BRANCH_INBOUND", // 지점 입고
  "CONSUME", // 지점 사용
  "ADJUST", // 재고 조정(실사·보정)
]);

// 이동 유형별 한글 라벨 (이력 필터 드롭다운용) — 6종 그대로
export const MOVEMENT_TYPE_LABEL: Record<MovementType, string> = {
  OPENING: "기초재고",
  INBOUND: "발주 입고",
  OUTBOUND: "출고",
  BRANCH_INBOUND: "지점 입고",
  CONSUME: "지점 사용",
  ADJUST: "조정",
};

// 이력 화면 배지는 입고/출고/조정 3종으로 묶어 표시 (docs D2 매핑 합의)
export const MOVEMENT_GROUP = {
  INBOUND: "입고",
  OUTBOUND: "출고",
  ADJUST: "조정",
  OPENING: "기초",
} as const;

export type MovementGroup = (typeof MOVEMENT_GROUP)[keyof typeof MOVEMENT_GROUP];

/** MovementType → 화면 그룹(입고/출고/조정/기초) */
export function movementGroupOf(type: MovementType): MovementGroup {
  switch (type) {
    case "INBOUND":
    case "BRANCH_INBOUND":
      return "입고";
    case "OUTBOUND":
    case "CONSUME":
      return "출고";
    case "ADJUST":
      return "조정";
    case "OPENING":
      return "기초";
  }
}

/** 재고 이동 한 건 (MovementResponse) */
export const movementSchema = z.object({
  id: z.number(),
  type: movementTypeSchema,
  sku: z.string(),
  itemName: z.string(),
  warehouseCode: z.string(),
  warehouseName: z.string(),
  quantityChange: z.number(), // 증감 수량(부호 포함)
  measuredQuantity: z.number().nullable(), // 실측 수량(ADJUST 등에서만)
  referenceNo: z.string().nullable(), // PO-/SO-/ADJ-…
  operationNo: z.string().nullable(), // 작업번호(지점 출고 묶음)
  reason: z.string().nullable(),
  createdAt: z.string(), // OffsetDateTime
});

export type MovementType = z.infer<typeof movementTypeSchema>;
export type Movement = z.infer<typeof movementSchema>;
