import { z } from "zod";

export const vendorStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

export const poStatusSchema = z.enum(["DRAFT", "PENDING", "CONFIRMED", "RECEIVED"]);

/** 공급사 상세 통계 (상세 조회 응답) */
export const vendorDetailStatsSchema = z.object({
  activePo: z.number(), // 진행중 PO
  tradeAmount30d: z.number(), // 최근 30일 거래액
  avgLeadTimeDays: z.number().nullable(), // 평균 리드 타임(일). RECEIVED PO 없으면 null
});

/** 공급 품목 (공급사가 발주한 적 있는 품목, 최근 발주 스냅샷) */
export const supplyItemSchema = z.object({
  partCode: z.string(),
  partName: z.string(),
  unit: z.string(),
  unitPrice: z.number(),
});

/** 최근 PO */
export const recentPoSchema = z.object({
  poNo: z.string(),
  status: poStatusSchema,
  amount: z.number(),
  date: z.string(), // YYYY-MM-DD
});

/** 비활성 사유 */
export const deactivationReasonSchema = z.enum([
  "QUALITY_ISSUE",
  "DELIVERY_DELAY",
  "CONTRACT_EXPIRED",
  "ETC",
]);

export const DEACTIVATION_REASON_LABEL: Record<DeactivationReason, string> = {
  QUALITY_ISSUE: "품질 이슈",
  DELIVERY_DELAY: "납기 지연",
  CONTRACT_EXPIRED: "계약 만료",
  ETC: "기타",
};

/** 비활성 처리 정보 (status === "INACTIVE"일 때만 존재) */
export const deactivationSchema = z.object({
  reason: deactivationReasonSchema, // 비활성 사유
  note: z.string(), // 상세 메모
  at: z.string(), // 비활성 처리 시각
  by: z.string(), // 처리한 사용자
});

/** 공급사(Vendor) 엔티티 (서버 응답 모양) */
export const vendorSchema = z.object({
  id: z.string(),
  code: z.string(), // VD-014
  name: z.string(),
  ceo: z.string(), // 대표자
  bizNo: z.string(), // 사업자번호
  phone: z.string(),
  address: z.string(),
  status: vendorStatusSchema,
  startedAt: z.string(), // 거래 시작일 (YYYY-MM-DD)
  activePoCount: z.number(), // 진행중 PO
  revenue30d: z.number(), // 최근 30일 거래액
  createdAt: z.string(),
  updatedAt: z.string(),
  deactivation: deactivationSchema.nullable(), // 비활성 처리 정보
});

/** 공급사 목록 행 (GET /api/vendors 응답 content[] 모양) */
export const vendorListItemSchema = z.object({
  id: z.number(),
  code: z.string(), // VD-014
  name: z.string(),
  contactPerson: z.string(), // 대표자
  phone: z.string(),
  address: z.string(),
  active: z.boolean(),
  createdAt: z.string(), // OffsetDateTime
  activePoCount: z.number(), // 진행중 PO
  revenue30d: z.number(), // 최근 30일 거래액
});

/** 비활성화 입력 (사유 + 메모) */
export const deactivateVendorSchema = z.object({
  reason: deactivationReasonSchema,
  note: z.string().max(500, "메모는 500자 이내로 입력하세요").optional(),
});

/** 공급사 등록 입력 (코드·집계·메타 필드 제외) */
export const createVendorSchema = z.object({
  name: z.string().min(1, "공급사명을 입력하세요"),
  ceo: z.string().min(1, "대표자명을 입력하세요"),
  phone: z.string().min(1, "대표 전화를 입력하세요"),
  address: z.string().min(1, "주소를 입력하세요"),
  startedAt: z.string().min(1, "거래 시작일을 선택하세요"),
});

export type Vendor = z.infer<typeof vendorSchema>;
export type VendorListItem = z.infer<typeof vendorListItemSchema>;
export type VendorStatus = z.infer<typeof vendorStatusSchema>;
export type Deactivation = z.infer<typeof deactivationSchema>;
export type DeactivationReason = z.infer<typeof deactivationReasonSchema>;
export type DeactivateVendorInput = z.infer<typeof deactivateVendorSchema>;
export type PoStatus = z.infer<typeof poStatusSchema>;
export type SupplyItem = z.infer<typeof supplyItemSchema>;
export type VendorDetailStats = z.infer<typeof vendorDetailStatsSchema>;
export type RecentPo = z.infer<typeof recentPoSchema>;
export type CreateVendorInput = z.infer<typeof createVendorSchema>;
