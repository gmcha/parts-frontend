import { keepPreviousData, useQuery } from "@tanstack/react-query";
import z from "zod";

import { api } from "@/lib/axios";

import type { UserFilterValue, UserSort } from "../filters";
import { userSchema } from "../schemas/user";

const userPageSchema = z.object({
  content: z.array(userSchema),
  page: z.number(),
  size: z.number(),
  totalElements: z.number(),
  totalPages: z.number(),
});

export type UserPage = z.infer<typeof userPageSchema>;

/** 프론트 정렬 옵션 → Spring Data sort 파라미터. */
const SORT_PARAM: Record<UserSort, string> = {
  created_desc: "createdAt,desc",
  created_asc: "createdAt,asc",
  name_asc: "name,asc",
  employee_asc: "employeeNumber,asc",
};

/**
 * 사용자 목록 (server-side 필터·정렬·페이징).
 * 백엔드 GET /users?keyword=&role=&tenancyCode=&status=&sort=&page=&size= → Page 응답.
 * page는 UI 1-base, 백엔드 0-base라 -1 변환.
 */
export function useUsers(filter: UserFilterValue, page: number, size = 10) {
  return useQuery({
    queryKey: ["users", filter, page, size],
    queryFn: async (): Promise<UserPage> => {
      const params: Record<string, string | number> = {
        page: page - 1,
        size,
        sort: SORT_PARAM[filter.sort],
      };
      const kw = filter.keyword.trim();
      if (kw) params.keyword = kw;
      if (filter.role !== "ALL") params.role = filter.role;
      if (filter.tenancy !== "ALL") params.tenancyCode = filter.tenancy;
      if (filter.status !== "ALL") params.status = filter.status;

      const { data } = await api.get("/users", { params });
      return userPageSchema.parse(data);
    },
    placeholderData: keepPreviousData, // 페이지/필터 전환 시 이전 결과 유지(깜빡임 방지)
    staleTime: 60 * 1000,
  });
}

/** 소속(tenancyCode) 필터 드롭다운 옵션. 목록과 별개로 전체 고유값을 받는다. */
export function useTenancyOptions() {
  return useQuery({
    queryKey: ["users", "tenancies"],
    queryFn: async (): Promise<string[]> => {
      const { data } = await api.get("/users/tenancies");
      return z.array(z.string()).parse(data);
    },
    staleTime: 5 * 60 * 1000,
  });
}
