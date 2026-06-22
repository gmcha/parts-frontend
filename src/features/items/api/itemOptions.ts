import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/axios";

// 부품 추가/수정 모달의 드롭다운 선택지. 자주 바뀌지 않으므로 길게 캐시한다.
const OPTIONS_STALE_TIME = 60 * 60 * 1000; // 1h

const categoriesResponseSchema = z.object({ categories: z.array(z.string()) });
const unitsResponseSchema = z.object({ units: z.array(z.string()) });

// GET /api/items/categories
async function fetchItemCategories(): Promise<string[]> {
  const { data } = await api.get("/items/categories");
  return categoriesResponseSchema.parse(data).categories;
}

// GET /api/items/units
async function fetchItemUnits(): Promise<string[]> {
  const { data } = await api.get("/items/units");
  return unitsResponseSchema.parse(data).units;
}

export function useItemCategories() {
  return useQuery({
    queryKey: ["items", "categories"],
    queryFn: fetchItemCategories,
    staleTime: OPTIONS_STALE_TIME,
  });
}

export function useItemUnits() {
  return useQuery({
    queryKey: ["items", "units"],
    queryFn: fetchItemUnits,
    staleTime: OPTIONS_STALE_TIME,
  });
}
