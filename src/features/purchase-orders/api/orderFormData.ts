import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

export interface VendorOption {
  id: string; // 공급사 코드 (VD-...) — 등록 요청의 vendorCode
  label: string; // (주)동성정밀 VD-014
}

// ───────── 임시 목업 참조 데이터 (창고·부품은 크로스 도메인이라 목업 유지) ─────────
export interface WarehouseOption {
  id: string;
  label: string; // 본사 중앙창고 #1 · 01 · 엔진
}

export interface PartOption {
  id: string;
  code: string;
  name: string;
  unit: string;
  unitPrice: number;
}

const MOCK_WAREHOUSE_OPTIONS: WarehouseOption[] = [
  { id: "WH-01", label: "본사 중앙창고 #1 · 01 · 엔진" },
  { id: "WH-02", label: "본사 중앙창고 #2 · 02 · 섀시" },
  { id: "WH-03", label: "인천 1창고 · 03 · 전장" },
];

const MOCK_PART_OPTIONS: PartOption[] = [
  {
    id: "P1",
    code: "HMC-EN-10042",
    name: "엔진오일 필터 2.0L gasoline",
    unit: "EA",
    unitPrice: 8400,
  },
  {
    id: "P2",
    code: "HMC-BR-20817",
    name: "브레이크 패드 세트 (전륜)",
    unit: "SET",
    unitPrice: 72000,
  },
  { id: "P3", code: "HMC-EN-31531", name: "에어 클리너 카트리지", unit: "EA", unitPrice: 14500 },
  { id: "P4", code: "HMC-IG-30551", name: "스파크 플러그 (이리듐)", unit: "EA", unitPrice: 6200 },
  { id: "P5", code: "HMC-AC-48229", name: '와이퍼 블레이드 24"', unit: "EA", unitPrice: 15300 },
  { id: "P6", code: "HMC-CL-50718", name: "엔진 쿨런트 1L", unit: "L", unitPrice: 4800 },
  { id: "P7", code: "HMC-WP-00229", name: "워터 펌프 어셈블리", unit: "EA", unitPrice: 48000 },
];
// ──────────────────────────────────────────────────

// 공급사 목록 응답 (CommonResponse.Offset<VendorResponse>)
interface VendorApiItem {
  code: string; // VD-...
  name: string;
}
interface VendorListApiResponse {
  content: VendorApiItem[];
}

export function useVendorOptions() {
  return useQuery({
    queryKey: ["vendor-options"],
    queryFn: async (): Promise<VendorOption[]> => {
      // 활성 공급사만, 드롭다운용이라 넉넉히 한 번에 받음
      const { data } = await api.get<VendorListApiResponse>("/vendors", {
        params: { active: true, size: 100, sort: "code" },
      });
      return data.content.map((v) => ({ id: v.code, label: `${v.name} ${v.code}` }));
    },
  });
}

export function useWarehouseOptions() {
  return useQuery({
    queryKey: ["warehouse-options"],
    queryFn: async () => {
      await new Promise((r) => setTimeout(r, 150));
      return MOCK_WAREHOUSE_OPTIONS;
    },
  });
}

export function usePartOptions() {
  return useQuery({
    queryKey: ["part-options"],
    queryFn: async () => {
      await new Promise((r) => setTimeout(r, 150));
      return MOCK_PART_OPTIONS;
    },
  });
}
