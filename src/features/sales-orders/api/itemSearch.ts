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
  unitPrice: number;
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
  unitPrice: number;
  active: boolean;
}
interface ItemListApiResponse {
  content: ItemApiItem[];
  totalPages: number;
}

function toItemOption(it: ItemApiItem): ItemOption {
  return {
    id: String(it.id),
    sku: it.sku,
    name: it.name,
    unit: it.unit,
    category: it.category,
    unitPrice: it.unitPrice,
  };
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
// 서버 페이지 크기가 고정(10)이라 카테고리에 11건 이상이면 1페이지만으론 누락되므로,
// 첫 페이지로 totalPages를 파악한 뒤 나머지 페이지를 병렬로 받아 전부 합친다.
export function useItemSearch(category: string, search: string) {
  return useQuery({
    queryKey: ["item-search", category, search],
    enabled: !!(category || search),
    queryFn: async (): Promise<ItemOption[]> => {
      const fetchPage = async (page: number) => {
        const { data } = await api.get<ItemListApiResponse>("/items", {
          params: {
            active: true,
            page,
            ...(category ? { category } : {}),
            ...(search ? { search } : {}),
          },
        });
        return data;
      };

      const first = await fetchPage(0);
      const rest =
        first.totalPages > 1
          ? (
              await Promise.all(
                Array.from({ length: first.totalPages - 1 }, (_, i) => fetchPage(i + 1)),
              )
            ).flatMap((d) => d.content)
          : [];

      return [...first.content, ...rest].map(toItemOption);
    },
  });
}

// 단일 sku → 단가. 부족 재고 '담기'처럼 카탈로그를 거치지 않는 경로의 가격 보강용. 없으면 0.
export async function fetchItemPriceBySku(sku: string): Promise<number> {
  const { data } = await api.get<ItemListApiResponse>("/items", {
    params: { active: true, page: 0, search: sku },
  });
  return data.content.find((x) => x.sku === sku)?.unitPrice ?? 0;
}
