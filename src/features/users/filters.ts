import type { UserRole, UserStatus } from "./schemas/user";

export type UserSort = "created_desc" | "created_asc" | "name_asc" | "employee_asc";

export const SORT_LABEL: Record<UserSort, string> = {
  created_desc: "최신 등록순",
  created_asc: "오래된 등록순",
  name_asc: "이름순",
  employee_asc: "사번순",
};

export interface UserFilterValue {
  keyword: string;
  role: UserRole | "ALL";
  tenancy: string | "ALL"; // tenancyCode
  status: UserStatus | "ALL";
  sort: UserSort;
}

export const INITIAL_USER_FILTER: UserFilterValue = {
  keyword: "",
  role: "ALL",
  tenancy: "ALL",
  status: "ALL",
  sort: "created_desc",
};
