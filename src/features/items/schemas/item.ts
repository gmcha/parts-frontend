import { z } from "zod";

export const itemStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

/** 부품 분류 — 백엔드(GET /api/items) enum 값과 동일. 필터 드롭다운 선택지로 사용 */
export const ITEM_CATEGORIES = [
  "엔진/오일",
  "엔진/필터",
  "점화",
  "제동",
  "동력전달",
  "현가·조향",
  "전장",
  "외장·기타",
] as const;

// 카테고리 값은 백엔드가 늘릴 수 있어 enum으로 고정하지 않고 문자열로 받는다(통신계약 우선).
export const itemCategorySchema = z.string();

/** 부품 목록 행 (GET /api/items 응답 content[] 모양) */
export const itemListItemSchema = z.object({
  code: z.string(), // HMC-EN-00214
  name: z.string(),
  category: itemCategorySchema,
  unit: z.string(), // EA, SET, L …
  safetyStock: z.number(), // 안전재고 기준
  status: itemStatusSchema,
  createdAt: z.iso.date(), // YYYY-MM-DD
});

/** 부품 상세 (목록 행 + 재고/단가 집계) */
export const itemDetailSchema = itemListItemSchema.extend({
  totalStock: z.number(), // 총 현재고
  warehouseCount: z.number(), // 보유 창고 수
  shortageWarehouses: z.number(), // 안전재고 미만 창고 수
  shipped30d: z.number(), // 최근 30일 출고
  unitPrice: z.number(), // 현재 단가
  updatedAt: z.iso.date(), // YYYY-MM-DD
});

export type ItemStatus = z.infer<typeof itemStatusSchema>;
export type ItemCategory = z.infer<typeof itemCategorySchema>;
export type ItemListItem = z.infer<typeof itemListItemSchema>;
export type ItemDetail = z.infer<typeof itemDetailSchema>;
