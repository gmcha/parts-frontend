import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

// 발주 라인에서 고르는 품목 1건 (item 서비스 응답에서 필요한 필드만 추림)
export interface ItemOption {
  id: string; // 품목 식별자 (라인 partId) — 응답 id를 문자열로
  code: string; // sku (라인 partCode)
  name: string;
  unit: string;
  unitPrice: number;
  category: string;
}

// GET /api/items/categories
interface CategoriesApiResponse {
  categories: string[];
}

// GET /api/items (CommonResponse 페이징)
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
    code: it.sku,
    name: it.name,
    unit: it.unit,
    unitPrice: it.unitPrice,
    category: it.category,
  };
}

// 카테고리 목록 — 8개 안팎이라 한 번 받아 캐시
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

// 단일 sku → 발주 라인용 ItemOption (부족재고 '담기'에서 라인 채우기). 정확 코드 매칭만, 없으면 null.
export async function fetchItemOptionBySku(sku: string): Promise<ItemOption | null> {
  const { data } = await api.get<ItemListApiResponse>("/items", {
    params: { active: true, page: 0, search: sku },
  });
  const it = data.content.find((x) => x.sku === sku);
  if (!it) return null;
  return toItemOption(it);
}

// 품목 조회 — 카테고리·검색어 모두 서버 필터링에 위임(둘 다 optional).
// 둘 다 비어있으면(둘러볼 기준 없음) 호출하지 않는다.
// 서버 페이지 크기가 고정(10)이라 카테고리에 11건 이상이면 1페이지만으론 누락되므로,
// 첫 페이지로 totalPages를 파악한 뒤 나머지 페이지를 병렬로 받아 전부 합친다.
export function useItemsByCategory(category: string, search: string) {
  return useQuery({
    queryKey: ["items", category, search],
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
