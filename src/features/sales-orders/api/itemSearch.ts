import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

// Item 도메인(8082, 게이트웨이 /api/items 경유) 부품 검색. 재고는 포함되지 않으며,
// 선택 후 Sales 폼 BFF(fetchFormItem)로 재고를 따로 받는다.
export interface ItemOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
  category: string;
}

interface CategoriesApiResponse {
  categories: string[];
}
interface ItemApiItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  active: boolean;
}
interface ItemListApiResponse {
  content: ItemApiItem[];
}

// 카테고리 목록 (GET /items/categories)
export function useItemCategories() {
  return useQuery({
    queryKey: ["item-categories"],
    queryFn: async (): Promise<string[]> => {
      const { data } = await api.get<CategoriesApiResponse>("/items/categories");
      return data.categories;
    },
    staleTime: 5 * 60 * 1000,
  });
}

// 부품 검색 (GET /items) — 카테고리·검색어 둘 다 비면 호출하지 않는다.
export function useItemSearch(category: string, search: string) {
  return useQuery({
    queryKey: ["items", category, search],
    enabled: !!(category || search),
    queryFn: async (): Promise<ItemOption[]> => {
      const { data } = await api.get<ItemListApiResponse>("/items", {
        params: {
          active: true,
          page: 0,
          ...(category ? { category } : {}),
          ...(search ? { search } : {}),
        },
      });
      return data.content.map((it) => ({
        id: String(it.id),
        sku: it.sku,
        name: it.name,
        unit: it.unit,
        category: it.category,
      }));
    },
  });
}
