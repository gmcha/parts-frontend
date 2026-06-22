import { z } from "zod";

/**
 * 창고(Warehouse) 스키마 — inventory-backend 계약 기준(SSOT).
 * 응답: WarehouseResponse / WarehousePageResponse / WarehouseOptionResponse
 * 입력: WarehouseCreateRequest / WarehouseUpdateRequest
 * (소속 지점 컬럼은 백엔드에 지점 명칭 데이터가 없어 제외 — docs/inventory-mockup-api-gaps.md A1)
 */

// 창고 유형 — 백엔드 WarehouseType enum과 1:1 (HQ=본사, DEALER=지점)
export const warehouseTypeSchema = z.enum(["HQ", "DEALER"]);

export const WAREHOUSE_TYPE_LABEL: Record<WarehouseType, string> = {
  HQ: "HQ",
  DEALER: "DEALER",
};

/** 창고 엔티티 (WarehouseResponse 응답 모양) */
export const warehouseSchema = z.object({
  id: z.number(),
  code: z.string(), // WH-SE-001
  name: z.string(),
  type: warehouseTypeSchema,
  address: z.string(),
  active: z.boolean(),
  createdAt: z.string(), // OffsetDateTime
});

/** 창고 목록 행 (WarehousePageResponse content[]) — 응답이 WarehouseResponse와 동일 */
export const warehouseListItemSchema = warehouseSchema;

/** 창고 옵션 (WarehouseOptionResponse) — 셀렉트용 경량 */
export const warehouseOptionSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
});

/** 창고 등록 입력 (WarehouseCreateRequest) — max 길이는 백엔드 @Size와 일치 */
export const createWarehouseSchema = z.object({
  code: z.string().min(1, "창고 코드를 입력하세요").max(20, "창고 코드는 20자 이내로 입력하세요"),
  name: z.string().min(1, "창고명을 입력하세요").max(100, "창고명은 100자 이내로 입력하세요"),
  type: warehouseTypeSchema,
  address: z.string().min(1, "주소를 입력하세요").max(500, "주소는 500자 이내로 입력하세요"),
});

/** 창고 수정 입력 (WarehouseUpdateRequest) — 코드·유형은 변경 불가 */
export const updateWarehouseSchema = z.object({
  name: z.string().min(1, "창고명을 입력하세요").max(100, "창고명은 100자 이내로 입력하세요"),
  address: z.string().min(1, "주소를 입력하세요").max(500, "주소는 500자 이내로 입력하세요"),
});

export type WarehouseType = z.infer<typeof warehouseTypeSchema>;
export type Warehouse = z.infer<typeof warehouseSchema>;
export type WarehouseListItem = z.infer<typeof warehouseListItemSchema>;
export type WarehouseOption = z.infer<typeof warehouseOptionSchema>;
export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>;
