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
import { vendorListItemSchema, vendorSchema } from "../schemas/vendor";

// ───────── 임시 목업 데이터 (상세는 백엔드 연동 전까지 유지) ─────────
const NAMES = [
  "(주)동성정밀",
  "한영오토파츠",
  "(주)경광전자",
  "대성브레이크",
  "성신아이텍",
  "(주)두산시스플랜",
  "삼정테크",
  "현대정공",
  "우신산업",
  "남양금속",
  "(주)일진베어링",
  "코리아씰",
];
const CEOS = ["김상호", "이정민", "박세진", "한미영", "윤재호", "최영석", "정다은", "강현우"];

function makeBizNo(n: number): string {
  const a = String(100 + (n % 800)).padStart(3, "0");
  const b = String((n * 7) % 100).padStart(2, "0");
  const c = String((n * 131) % 100000).padStart(5, "0");
  return `${a}-${b}-${c}`;
}

const MOCK_VENDORS: Vendor[] = Array.from({ length: 62 }, (_, i) => {
  const n = i + 1;
  const status: VendorStatus = i % 4 === 3 ? "INACTIVE" : "ACTIVE";
  return {
    id: String(n),
    code: `VD-${String(n).padStart(3, "0")}`,
    name: NAMES[i % NAMES.length],
    ceo: CEOS[i % CEOS.length],
    bizNo: makeBizNo(n),
    phone: `02-${String(1000 + (n % 9000)).padStart(4, "0")}-${String((n * 13) % 10000).padStart(4, "0")}`,
    address: "경기 안산시 단원구 별망로 178",
    status,
    startedAt: `20${22 + (i % 4)}-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 27) + 1).padStart(2, "0")}`,
    activePoCount: status === "INACTIVE" ? 0 : (n * 3) % 11,
    revenue30d: ((n * 1_240_000) % 95_000_000) + 1_200_000,
    createdAt: "2024-08-11",
    updatedAt: "2026-05-20 14:32",
    deactivation:
      status === "INACTIVE"
        ? {
            reason: "QUALITY_ISSUE",
            note: "2026·05·18 입고분 (PO-2026-0417) 중 12개 불량 확인. 재발 시 거래 재검토.",
            at: "2026-05-22 11:18",
            by: "박지운",
          }
        : null,
  };
});

const MOCK_ITEMS: SupplyItem[] = [
  {
    partCode: "HMC-EN-10042",
    partName: "엔진오일 필터 2.0L gasoline",
    unit: "EA",
    unitPrice: 8400,
    leadTimeDays: 4,
  },
  {
    partCode: "HMC-EN-31531",
    partName: "에어 클리너 카트리지",
    unit: "EA",
    unitPrice: 14500,
    leadTimeDays: 5,
  },
  {
    partCode: "HMC-IG-30551",
    partName: "스파크 플러그 (이리듐)",
    unit: "EA",
    unitPrice: 6200,
    leadTimeDays: 7,
  },
  {
    partCode: "HMC-CL-50718",
    partName: "엔진 쿨런트 1L",
    unit: "L",
    unitPrice: 4800,
    leadTimeDays: 3,
  },
  {
    partCode: "HMC-WP-00229",
    partName: "워터 펌프 어셈블리",
    unit: "EA",
    unitPrice: 48000,
    leadTimeDays: 10,
  },
];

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
    startedAt: d.createdAt.slice(0, 10), // 거래 시작일 미제공 → 등록일로 대체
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

async function fetchVendorDetail(code: string): Promise<{
  vendor: Vendor;
  stats: VendorDetailStats;
  items: SupplyItem[];
  recentPo: RecentPo[];
}> {
  // 1단계: 기본 정보만 실제 API 연동
  const { data } = await api.get<VendorDetailApiResponse>(`/vendors/${code}`);
  const vendor = toVendor(data);

  // TODO: 아래 3가지는 다음 단계에서 실제 API로 교체 (현재 목업)
  const mockBase = MOCK_VENDORS[0];
  return {
    vendor,
    stats: {
      activePo: mockBase.activePoCount,
      tradeAmount30d: mockBase.revenue30d,
      avgLeadTimeDays: 5,
    },
    items: MOCK_ITEMS,
    recentPo: MOCK_RECENT_PO,
  };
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
