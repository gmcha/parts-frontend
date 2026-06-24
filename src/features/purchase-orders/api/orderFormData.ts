import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

export interface VendorOption {
  id: string; // 공급사 코드 (VD-...) — 등록 요청의 vendorCode
  label: string; // (주)동성정밀 VD-014
}

// 창고 옵션 — id는 주문의 targetWarehouseCode로 쓰이므로 백엔드 warehouse code를 담는다
export interface WarehouseOption {
  id: string; // 창고 코드 (WH-...)
  label: string; // 창고명
  warehouseId: number; // 숫자 PK — 부족재고 조회(/stocks?warehouseId=)에 필요
}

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
      return data.content.map((v) => ({ id: v.code, label: v.name }));
    },
  });
}

// 창고 옵션 응답 (WarehouseOptionListResponse) — inventory(8083), 게이트웨이 경유
interface WarehouseOptionApiItem {
  id: number;
  code: string;
  name: string;
}
interface WarehouseOptionListApiResponse {
  content: WarehouseOptionApiItem[];
}

export function useWarehouseOptions() {
  return useQuery({
    queryKey: ["warehouse-options"],
    queryFn: async (): Promise<WarehouseOption[]> => {
      const { data } = await api.get<WarehouseOptionListApiResponse>(
        "/warehouses/options?operation=INBOUND",
      );
      return data.content.map((w) => ({ id: w.code, label: w.name, warehouseId: w.id }));
    },
  });
}
