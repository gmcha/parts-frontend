import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { formatKstDate, formatKstDateTime } from "@/lib/datetime";
import { parseRows } from "@/lib/zodList";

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
  recentPoSchema,
  supplyItemSchema,
  vendorDetailStatsSchema,
  vendorListItemSchema,
  vendorSchema,
} from "../schemas/vendor";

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
    items: parseRows(listRes.data.content, vendorListItemSchema, "vendor"),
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

// OffsetDateTime → KST "2026-05-20 14:32" (offset 무시 slice는 9시간 어긋나므로 formatKst 사용)
const toDateTime = (v: string | null): string => (v ? formatKstDateTime(v) : "");

// 백엔드 상세 응답 → 화면이 쓰는 Vendor 모양으로 변환 (기본 정보만 실데이터)
function toVendor(d: VendorDetailApiResponse): Vendor {
  return vendorSchema.parse({
    id: String(d.id),
    code: d.code,
    name: d.name,
    ceo: d.contactPerson, // 백엔드 contactPerson = 화면의 대표자
    phone: d.phone,
    address: d.address,
    status: d.active ? "ACTIVE" : "INACTIVE",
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

// 백엔드 공급사 최근 PO 응답 (VendorRecentPoResponse) — 발주된 것만(orderedAt 존재), 발주일 desc, size건
interface VendorRecentPoApiResponse {
  vendorCode: string;
  items: {
    poNumber: string;
    status: string; // recentPoSchema.parse로 PoStatus(CONFIRMED|RECEIVED|CANCELED) 검증
    totalAmount: number;
    orderedAt: string; // OffsetDateTime
  }[];
}

async function fetchVendorDetail(code: string): Promise<{
  vendor: Vendor;
  stats: VendorDetailStats;
}> {
  // 기본 정보 + 통계만 실연동. 공급 품목·최근 PO는 별도 쿼리로 분리(실패해도 상세 페이지는 살림).
  const [detailRes, statsRes] = await Promise.all([
    api.get<VendorDetailApiResponse>(`/vendors/${encodeURIComponent(code)}`),
    api.get<VendorDetailStatsApiResponse>(`/vendors/${encodeURIComponent(code)}/stats`),
  ]);

  return {
    vendor: toVendor(detailRes.data),
    stats: vendorDetailStatsSchema.parse(statsRes.data),
  };
}

// 최근 PO — 독립 쿼리(실패해도 상세 페이지는 살아있게). 발주된 것만·CANCELED 포함·발주일 desc·top 5.
async function fetchVendorRecentPo(code: string): Promise<RecentPo[]> {
  const { data } = await api.get<VendorRecentPoApiResponse>(
    `/vendors/${encodeURIComponent(code)}/recent-po`,
    { params: { size: 5 } },
  );
  return data.items.map((it) =>
    recentPoSchema.parse({
      poNo: it.poNumber,
      status: it.status,
      amount: it.totalAmount,
      date: formatKstDate(it.orderedAt), // OffsetDateTime → KST YYYY-MM-DD
    }),
  );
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
    items.push(...parseRows(data.content, supplyItemSchema, "supplyItem"));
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

export function useVendorRecentPo(code: string) {
  return useQuery({
    queryKey: ["vendors", "detail", code, "recent-po"],
    queryFn: () => fetchVendorRecentPo(code),
    enabled: Boolean(code),
  });
}
