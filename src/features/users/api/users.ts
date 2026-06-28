import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import z from "zod";

import { api } from "@/lib/axios";
import { toastSuccess } from "@/lib/toast";

import type { UserFilterValue, UserSort } from "../filters";
import type { CreateUserInput, EditUserInput, User } from "../schemas/user";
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

/** 필터+페이지+크기 → 백엔드 쿼리 파라미터. page는 UI 1-base, 백엔드 0-base라 -1 변환. */
function buildUserParams(filter: UserFilterValue, page: number, size: number) {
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
  return params;
}

/**
 * 사용자 목록 (server-side 필터·정렬·페이징).
 * 백엔드 GET /users?keyword=&role=&tenancyCode=&status=&sort=&page=&size= → Page 응답.
 */
export function useUsers(filter: UserFilterValue, page: number, size = 10) {
  return useQuery({
    queryKey: ["users", filter, page, size],
    queryFn: async (): Promise<UserPage> => {
      const { data } = await api.get("/users", { params: buildUserParams(filter, page, size) });
      return userPageSchema.parse(data);
    },
    placeholderData: keepPreviousData, // 페이지/필터 전환 시 이전 결과 유지(깜빡임 방지)
    staleTime: 60 * 1000,
  });
}

/**
 * 내보내기용 — 현재 필터에 맞는 전체 사용자를 페이지 없이 한 번에 받는다.
 * 1차로 총건수를 받고 그 크기로 재요청(0건이면 빈 배열). 인쇄/PDF export에서 사용.
 */
export async function fetchAllUsers(filter: UserFilterValue): Promise<User[]> {
  const first = userPageSchema.parse(
    (await api.get("/users", { params: buildUserParams(filter, 1, 1) })).data,
  );
  if (first.totalElements === 0) return [];
  const full = userPageSchema.parse(
    (await api.get("/users", { params: buildUserParams(filter, 1, first.totalElements) })).data,
  );
  return full.content;
}

const createUserResponseSchema = z.object({
  id: z.string(),
  employeeNumber: z.string(),
  name: z.string(),
  email: z.string(),
  // 자동 발급 시에만 채워짐. 직접 입력이면 null.
  tempPassword: z.string().nullable(),
});

export type CreateUserResult = z.infer<typeof createUserResponseSchema>;

/** tenancyCode에서 tenancyType 유추 (소속 select 단일값 → 백엔드 2필드 보정). */
function inferTenancyType(tenancyCode: string): "HQ" | "BRANCH" {
  return /HQ/i.test(tenancyCode) ? "HQ" : "BRANCH";
}

/** 사용자 등록 (POST /users). 성공 시 목록 무효화. tempPassword 포함 응답 반환. */
export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateUserInput): Promise<CreateUserResult> => {
      const { data } = await api.post("/users", {
        employeeNumber: input.employeeNumber.trim(),
        name: input.name.trim(),
        email: input.email.trim(),
        position: input.position?.trim() || null,
        role: input.role,
        tenancyType: inferTenancyType(input.tenancyCode),
        tenancyCode: input.tenancyCode,
        // 직접 입력일 때만 비번 전송, 자동이면 생략 → 백엔드가 임시비번 발급.
        password: input.pwMode === "manual" ? input.password : undefined,
      });
      return createUserResponseSchema.parse(data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"], refetchType: "all" });
      toastSuccess("사용자를 등록했습니다.");
    },
  });
}

/** 사용자 정보 수정 (PUT /users/{id}, ADMIN). */
export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: EditUserInput }) => {
      await api.put(`/users/${id}`, {
        name: input.name.trim(),
        position: input.position?.trim() || null,
        role: input.role,
        status: input.status,
        tenancyType: inferTenancyType(input.tenancyCode),
        tenancyCode: input.tenancyCode,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"], refetchType: "all" });
      toastSuccess("사용자 정보를 수정했습니다.");
    },
  });
}

/** 비밀번호 초기화 (POST /users/{id}/password-reset, ADMIN). 임시비번 반환, 계정 PENDING 전환. */
export function useResetUserPassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<string> => {
      const { data } = await api.post(`/users/${id}/password-reset`);
      return z.object({ tempPassword: z.string() }).parse(data).tempPassword;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"], refetchType: "all" });
      toastSuccess("비밀번호를 초기화했습니다.");
    },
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
