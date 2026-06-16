import { useQuery } from "@tanstack/react-query";

// ───────── 임시 목업 참조 데이터 (백엔드 연동 전까지) ─────────
export interface VendorOption {
  id: string;
  label: string; // (주)동성정밀 SUP-014
}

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

const MOCK_VENDOR_OPTIONS: VendorOption[] = [
  { id: "VD-014", label: "(주)동성정밀 SUP-014" },
  { id: "VD-007", label: "한영오토파츠 SUP-007" },
  { id: "VD-022", label: "(주)경광전자 SUP-022" },
  { id: "VD-001", label: "대성브레이크 SUP-001" },
  { id: "VD-011", label: "(주)두산시스플랜 SUP-011" },
];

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

export function useVendorOptions() {
  return useQuery({
    queryKey: ["vendor-options"],
    queryFn: async () => {
      await new Promise((r) => setTimeout(r, 150));
      return MOCK_VENDOR_OPTIONS;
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
