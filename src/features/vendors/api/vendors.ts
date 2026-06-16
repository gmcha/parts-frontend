import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type {
  RecentPo,
  SupplyItem,
  Vendor,
  VendorDetailStats,
  VendorStatus,
} from "../schemas/vendor";
import { vendorSchema } from "../schemas/vendor";

// ───────── 임시 목업 데이터 (백엔드 연동 전까지) ─────────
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

export type VendorSort = "REVENUE_DESC" | "REVENUE_ASC" | "PO_DESC" | "NAME_ASC";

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
  items: Vendor[];
  total: number;
  stats: VendorStats;
}

const SORTERS: Record<VendorSort, (a: Vendor, b: Vendor) => number> = {
  REVENUE_DESC: (a, b) => b.revenue30d - a.revenue30d,
  REVENUE_ASC: (a, b) => a.revenue30d - b.revenue30d,
  PO_DESC: (a, b) => b.activePoCount - a.activePoCount,
  NAME_ASC: (a, b) => a.name.localeCompare(b.name, "ko"),
};

async function fetchVendors(params: VendorListParams): Promise<VendorListResult> {
  // ▼ 실제 백엔드 연동 시엔 이 두 줄로 교체:
  //   const { data } = await api.get('/vendors', { params })
  //   return data
  await new Promise((r) => setTimeout(r, 300)); // 네트워크 흉내

  const stats: VendorStats = {
    total: MOCK_VENDORS.length,
    activePoTotal: MOCK_VENDORS.reduce((sum, v) => sum + v.activePoCount, 0),
    active: MOCK_VENDORS.filter((v) => v.status === "ACTIVE").length,
    inactive: MOCK_VENDORS.filter((v) => v.status === "INACTIVE").length,
  };

  let rows = MOCK_VENDORS;
  if (params.keyword) {
    const kw = params.keyword.toLowerCase();
    rows = rows.filter(
      (v) => v.name.toLowerCase().includes(kw) || v.code.toLowerCase().includes(kw),
    );
  }
  if (params.status && params.status !== "ALL")
    rows = rows.filter((v) => v.status === params.status);

  rows = [...rows].sort(SORTERS[params.sort ?? "REVENUE_DESC"]);

  const total = rows.length;
  const start = (params.page - 1) * params.pageSize;
  const items = rows.slice(start, start + params.pageSize).map((v) => vendorSchema.parse(v));
  return { items, total, stats };
}

async function fetchVendor(id: string): Promise<{
  vendor: Vendor;
  stats: VendorDetailStats;
  items: SupplyItem[];
  recentPo: RecentPo[];
}> {
  await new Promise((r) => setTimeout(r, 300));
  const found = MOCK_VENDORS.find((v) => v.id === id) ?? MOCK_VENDORS[0];
  const vendor = vendorSchema.parse(found);
  return {
    vendor,
    stats: {
      activePo: vendor.activePoCount,
      tradeAmount30d: vendor.revenue30d,
      avgLeadTimeDays: Math.round((3 + (Number(vendor.id) % 8) + 0.2) * 10) / 10,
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

export function useVendor(id: string) {
  return useQuery({
    queryKey: ["vendors", id],
    queryFn: () => fetchVendor(id),
    enabled: Boolean(id),
  });
}
