import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { parseRows } from "@/lib/zodList";

import type { Warehouse, WarehouseOption } from "../schemas/warehouse";
import { warehouseOptionSchema, warehouseSchema } from "../schemas/warehouse";

// 백엔드 목록 응답 (WarehousePageResponse)
interface WarehousePageApiResponse {
  content: unknown[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/**
 * 창고 전체 조회.
 * 서버 목록(GET /api/warehouses)은 pageable만 받고 검색/유형/상태 필터가 없어(docs A2),
 * 전체를 받아 화면에서 클라이언트 필터·페이지네이션한다. (창고 수는 적어 전량 로드가 안전)
 */
async function fetchAllWarehouses(): Promise<Warehouse[]> {
  const SIZE = 100;
  const items: Warehouse[] = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages) {
    const { data } = await api.get<WarehousePageApiResponse>("/warehouses", {
      params: { page, size: SIZE },
    });
    items.push(...parseRows(data.content, warehouseSchema, "warehouse"));
    totalPages = data.totalPages;
    page += 1;
  }

  return items;
}

// GET /api/warehouses/{code} — 단건 조회 (창고 상세)
async function fetchWarehouse(code: string): Promise<Warehouse> {
  const { data } = await api.get<unknown>(`/warehouses/${encodeURIComponent(code)}`);
  return warehouseSchema.parse(data);
}

// 백엔드 옵션 응답 (WarehouseOptionListResponse)
interface WarehouseOptionListApiResponse {
  content: unknown[];
}

// 활성 창고 옵션 (셀렉트용). operation 주면 그 작업이 가능한 창고 유형만 필터(백엔드 처리).
async function fetchWarehouseOptions(): Promise<WarehouseOption[]> {
  const { data } = await api.get<WarehouseOptionListApiResponse>("/warehouses/options");
  return parseRows(data.content, warehouseOptionSchema, "warehouseOption");
}

export function useWarehouses(enabled = true) {
  return useQuery({
    queryKey: ["warehouses"],
    queryFn: fetchAllWarehouses,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useWarehouse(code: string) {
  return useQuery({
    queryKey: ["warehouses", "detail", code],
    queryFn: () => fetchWarehouse(code),
    enabled: Boolean(code),
  });
}

export function useWarehouseOptions() {
  return useQuery({
    queryKey: ["warehouses", "options"],
    queryFn: fetchWarehouseOptions,
  });
}
