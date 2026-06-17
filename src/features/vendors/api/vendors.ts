import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type {
  DeactivationReason,
  RecentPo,
  SupplyItem,
  Vendor,
  VendorDetailStats,
  VendorListItem,
  VendorStatus,
} from "../schemas/vendor";
import {
  supplyItemSchema,
  vendorDetailStatsSchema,
  vendorListItemSchema,
  vendorSchema,
} from "../schemas/vendor";

// ───────── 임시 목업 데이터 (최근 PO는 백엔드 연동 전까지 유지) ─────────
const MOCK_RECENT_PO: RecentPo[] = [
  { poNo: "PO-2026-0421", status: "CONFIRMED", amount: 14_820_000, date: "2026-05-20" },
  { poNo: "PO-2026-0417", status: "CONFIRMED", amount: 3_840_000, date: "2026-05-18" },
  { poNo: "PO-2026-0405", status: "RECEIVED", amount: 8_640_000, date: "2026-05-14" },
  { poNo: "PO-2026-0391", status: "RECEIVED", amount: 22_180_000, date: "2026-05-09" },
  { poNo: "PO-2026-0377", status: "RECEIVED", amount: 18_320_000, date: "2026-05-02" },
  { poNo: "PO-2026-0362", status: "RECEIVED", amount: 11_240_000, date: "2026-04-26" },
];
// ──────────────────────────────────────────────────

// 백엔드 정렬 옵션과 1:1 (recentTrade=최근 거래순, code=코드순)
export type VendorSort = "recentTrade" | "code";

export const DEFAULT_VENDOR_SORT: VendorSort = "recentTrade";

export interface VendorListParams {
  keyword?: string;
  status?: VendorStatus | "ALL";
  sort?: VendorSort;
  page: number;
  pageSize: number;
}

export interface VendorStats {
  total: number;
  activePoTotal: number;
  active: number;
  inactive: number;
}

export interface VendorListResult {
  items: VendorListItem[];
  total: number;
  stats: VendorStats;
}

// 백엔드 목록 응답 (CommonResponse.Offset<VendorListResponse>)
interface VendorListApiResponse {
  content: VendorListItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// 백엔드 통계 응답 (VendorStatsResponse)
interface VendorStatsApiResponse {
  totalCount: number;
  activeCount: number;
  inactiveCount: number;
  activePoCount: number;
  activePoAmount: number;
}

// 상태 필터(ALL/ACTIVE/INACTIVE) → 백엔드 active 파라미터(true/false/미전송)
function toActiveParam(status?: VendorStatus | "ALL"): boolean | undefined {
  if (status === "ACTIVE") return true;
  if (status === "INACTIVE") return false;
  return undefined;
}

async function fetchVendors(params: VendorListParams): Promise<VendorListResult> {
  const [listRes, statsRes] = await Promise.all([
    api.get<VendorListApiResponse>("/vendors", {
      params: {
        search: params.keyword || undefined,
        active: toActiveParam(params.status),
        sort: params.sort ?? DEFAULT_VENDOR_SORT,
        page: params.page - 1, // 프론트 1-base → 백엔드 0-base
        size: params.pageSize,
      },
    }),
    api.get<VendorStatsApiResponse>("/vendors/stats"),
  ]);

  const stats: VendorStats = {
    total: statsRes.data.totalCount,
    activePoTotal: statsRes.data.activePoCount,
    active: statsRes.data.activeCount,
    inactive: statsRes.data.inactiveCount,
  };

  return {
    items: listRes.data.content.map((it) => vendorListItemSchema.parse(it)),
    total: listRes.data.totalElements,
    stats,
  };
}

// 백엔드 공급사 상세 응답 (VendorDetailResponse) — 기본 정보 + 비활성 사유 (+최근 PO는 다음 단계)
interface VendorDetailApiResponse {
  id: number;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  address: string;
  active: boolean;
  deactivationReasonCode: DeactivationReason | null;
  deactivationReason: string | null;
  deactivatedAt: string | null;
  deactivatedBy: string | null;
  deactivatedName: string | null;
  createdAt: string; // OffsetDateTime
  updatedAt: string; // OffsetDateTime
}

// OffsetDateTime("2026-05-20T14:32:00+09:00") → "2026-05-20 14:32"
const toDateTime = (v: string | null): string => (v ? v.slice(0, 16).replace("T", " ") : "");

// 백엔드 상세 응답 → 화면이 쓰는 Vendor 모양으로 변환 (기본 정보만 실데이터)
function toVendor(d: VendorDetailApiResponse): Vendor {
  return vendorSchema.parse({
    id: String(d.id),
    code: d.code,
    name: d.name,
    ceo: d.contactPerson, // 백엔드 contactPerson = 화면의 대표자
    bizNo: "", // 백엔드 미제공
    phone: d.phone,
    address: d.address,
    status: d.active ? "ACTIVE" : "INACTIVE",
    startedAt: "", // 백엔드 미제공 — 합성값 대신 빈 값(화면에서 미표시 처리)
    activePoCount: 0, // TODO: 통계 API 연결 시 교체
    revenue30d: 0, // TODO: 통계 API 연결 시 교체
    createdAt: toDateTime(d.createdAt),
    updatedAt: toDateTime(d.updatedAt),
    deactivation: d.active
      ? null
      : {
          reason: d.deactivationReasonCode ?? "ETC",
          note: d.deactivationReason ?? "",
          at: toDateTime(d.deactivatedAt),
          by: d.deactivatedName ?? d.deactivatedBy ?? "",
        },
  });
}

// 백엔드 공급사 상세 통계 응답 (VendorDetailStatsResponse)
interface VendorDetailStatsApiResponse {
  activePo: number;
  tradeAmount30d: number;
  avgLeadTimeDays: number | null;
}

async function fetchVendorDetail(code: string): Promise<{
  vendor: Vendor;
  stats: VendorDetailStats;
  recentPo: RecentPo[];
}> {
  // 기본 정보 + 통계 실연동 (공급 품목은 useVendorSupplyItems로 분리)
  const [detailRes, statsRes] = await Promise.all([
    api.get<VendorDetailApiResponse>(`/vendors/${encodeURIComponent(code)}`),
    api.get<VendorDetailStatsApiResponse>(`/vendors/${encodeURIComponent(code)}/stats`),
  ]);

  return {
    vendor: toVendor(detailRes.data),
    stats: vendorDetailStatsSchema.parse(statsRes.data),
    // TODO: 최근 PO는 다음 단계에서 실제 API로 교체 (현재 목업)
    recentPo: MOCK_RECENT_PO,
  };
}

// 백엔드 공급 품목 응답 (CommonResponse.Offset<VendorSupplyItemResponse>)
interface VendorSupplyItemsApiResponse {
  content: SupplyItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

async function fetchVendorSupplyItems(
  code: string,
): Promise<{ items: SupplyItem[]; total: number }> {
  // 상세 화면은 페이지네이션 UI 없이 전체를 보여주므로, 모든 페이지를 순회해 누적한다(백엔드 size 상한 100).
  const SIZE = 100;
  const items: SupplyItem[] = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages) {
    const { data } = await api.get<VendorSupplyItemsApiResponse>(
      `/vendors/${encodeURIComponent(code)}/items`,
      {
        params: { page, size: SIZE },
      },
    );
    items.push(...data.content.map((it) => supplyItemSchema.parse(it)));
    totalPages = data.totalPages;
    page += 1;
  }

  return { items, total: items.length };
}

export function useVendors(params: VendorListParams) {
  return useQuery({
    queryKey: ["vendors", params],
    queryFn: () => fetchVendors(params),
    placeholderData: keepPreviousData,
  });
}

export function useVendor(code: string) {
  return useQuery({
    queryKey: ["vendors", "detail", code],
    queryFn: () => fetchVendorDetail(code),
    enabled: Boolean(code),
  });
}

export function useVendorSupplyItems(code: string) {
  return useQuery({
    queryKey: ["vendors", "detail", code, "items"],
    queryFn: () => fetchVendorSupplyItems(code),
    enabled: Boolean(code),
  });
}
