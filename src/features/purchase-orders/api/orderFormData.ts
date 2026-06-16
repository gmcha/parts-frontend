import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

export interface VendorOption {
  id: string; // 공급사 코드 (VD-...) — 등록 요청의 vendorCode
  label: string; // (주)동성정밀 VD-014
}

// ───────── 임시 목업 참조 데이터 (창고는 크로스 도메인이라 목업 유지) ─────────
export interface WarehouseOption {
  id: string;
  label: string; // 본사 중앙창고 #1 · 01 · 엔진
}

// 임시: GET /api/warehouses(inventory 8083) 나오기 전까지 실제 백엔드 코드로 맞춰둠.
// 본사 중앙창고(WH-HQ-001)만 사용. id는 발주 요청의 targetWarehouseCode로 전송됨.
const MOCK_WAREHOUSE_OPTIONS: WarehouseOption[] = [{ id: "WH-HQ-001", label: "본사 중앙창고" }];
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
