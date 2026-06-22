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

/** 부품 추가 입력 (POST /api/items 요청 본문) — 카테고리/단위 선택지는 서버에서 받아오므로 문자열 검증만 한다 */
export const createItemSchema = z.object({
  sku: z.string().trim().min(1, "부품코드를 입력하세요."),
  name: z.string().trim().min(1, "부품명을 입력하세요."),
  category: z.string().min(1, "카테고리를 선택하세요."),
  unit: z.string().min(1, "단위를 선택하세요."),
  // 빈 입력은 valueAsNumber로 NaN → invalid_type 메시지 노출
  safetyStock: z
    .number({ message: "안전재고 기준을 입력하세요." })
    .int("정수로 입력하세요.")
    .min(0, "0 이상이어야 합니다."),
  unitPrice: z
    .number({ message: "단위 가격을 입력하세요." })
    .int("정수로 입력하세요.")
    .positive("0보다 커야 합니다."),
});

/** 부품 수정 입력 (PUT /api/items/{sku} 요청 본문) — sku·name은 수정 불가라 생성 입력에서 제외 */
export const editItemSchema = createItemSchema.pick({
  category: true,
  unit: true,
  safetyStock: true,
  unitPrice: true,
});

/** 부품 단건 응답 (POST/PUT/GET /api/items[/{sku}] data — 모양 동일) */
export const createdItemSchema = z.object({
  id: z.number(),
  sku: z.string(),
  name: z.string(),
  category: z.string(),
  unit: z.string(),
  safetyStock: z.number(),
  unitPrice: z.number(),
  active: z.boolean(),
  // 서버는 오프셋 포함 ISO datetime으로 응답 (예: 2026-06-21T07:29:42.099290053+09:00)
  createdAt: z.iso.datetime({ offset: true }),
});

export type ItemStatus = z.infer<typeof itemStatusSchema>;
export type ItemCategory = z.infer<typeof itemCategorySchema>;
export type ItemListItem = z.infer<typeof itemListItemSchema>;
export type ItemDetail = z.infer<typeof itemDetailSchema>;
export type CreateItemInput = z.infer<typeof createItemSchema>;
export type EditItemInput = z.infer<typeof editItemSchema>;
export type CreatedItem = z.infer<typeof createdItemSchema>;
