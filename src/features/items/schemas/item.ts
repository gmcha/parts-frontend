import { z } from "zod";

export const itemStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

/** 부품 분류 (대분류 · 소분류) — 필터/등록 폼에서 선택지로 사용 */
export const ITEM_CATEGORIES = [
  "엔진·오일",
  "엔진·흡배기",
  "엔진·점화",
  "엔진·냉각",
  "제동·마모/소모",
  "전장·전원",
  "현가·댐퍼",
  "램프·외장",
  "공조·컴프레서",
  "변속·오일/액",
] as const;

export const itemCategorySchema = z.enum(ITEM_CATEGORIES);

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

/** 부품 등록 입력 (코드·집계·메타 필드 제외) */
export const createItemSchema = z.object({
  name: z.string().min(1, "부품명을 입력하세요"),
  category: itemCategorySchema,
  unit: z.string().min(1, "단위를 입력하세요"),
  safetyStock: z
    .number({ error: "안전재고 기준을 숫자로 입력하세요" })
    .int("정수로 입력하세요")
    .min(0, "0 이상으로 입력하세요"),
});

export type ItemStatus = z.infer<typeof itemStatusSchema>;
export type ItemCategory = z.infer<typeof itemCategorySchema>;
export type ItemListItem = z.infer<typeof itemListItemSchema>;
export type ItemDetail = z.infer<typeof itemDetailSchema>;
export type CreateItemInput = z.infer<typeof createItemSchema>;
