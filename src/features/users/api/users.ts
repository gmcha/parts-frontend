import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { User, UserRole, UserStatus } from "../schemas/user";
import { userSchema } from "../schemas/user";

// ───────── 임시 목업 데이터 (백엔드 연동 전까지) ─────────
const BRANCHES = [
  "HQ",
  "서울 1창고",
  "부산 2창고",
  "인천 1창고",
  "대구 1창고",
  "광주 1창고",
  "대전 1창고",
];
const ROLES: UserRole[] = ["ADMIN", "HQ_MANAGER", "HQ_STAFF", "BRANCH_MANAGER", "BRANCH_STAFF"];
const SURNAMES = ["김", "이", "박", "최", "정", "한", "오", "윤", "서", "강", "조", "장"];
const GIVEN = [
  "성수",
  "민호",
  "서연",
  "도윤",
  "하늘",
  "지우",
  "세훈",
  "가람",
  "연우",
  "주원",
  "지민",
  "현우",
];

const MOCK_USERS: User[] = Array.from({ length: 96 }, (_, i) => {
  const n = i + 1;
  return {
    id: String(n),
    employeeNo: `HMC${String(n).padStart(4, "0")}`,
    name: SURNAMES[i % SURNAMES.length] + GIVEN[i % GIVEN.length],
    email: `user${n}@hyundaiparts.com`,
    branch: BRANCHES[i % BRANCHES.length],
    role: ROLES[i % ROLES.length],
    status: (i % 7 === 2 ? "PENDING" : i % 11 === 5 ? "SUSPENDED" : "ACTIVE") as UserStatus,
    joinedAt: `20${22 + (i % 4)}-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 27) + 1).padStart(2, "0")}`,
  };
});
// ──────────────────────────────────────────────────

export interface UserListParams {
  keyword?: string;
  role?: UserRole | "ALL";
  status?: UserStatus | "ALL";
  page: number;
  pageSize: number;
}

export interface UserListResult {
  items: User[];
  total: number;
}

async function fetchUsers(params: UserListParams): Promise<UserListResult> {
  // ▼ 실제 백엔드 연동 시엔 이 두 줄로 교체:
  //   const { data } = await api.get('/users', { params })
  //   return data
  await new Promise((r) => setTimeout(r, 300)); // 네트워크 흉내

  let rows = MOCK_USERS;
  if (params.keyword) {
    const kw = params.keyword.toLowerCase();
    rows = rows.filter(
      (u) => u.name.toLowerCase().includes(kw) || u.employeeNo.toLowerCase().includes(kw),
    );
  }
  if (params.role && params.role !== "ALL") rows = rows.filter((u) => u.role === params.role);
  if (params.status && params.status !== "ALL")
    rows = rows.filter((u) => u.status === params.status);

  const total = rows.length;
  const start = (params.page - 1) * params.pageSize;
  const items = rows.slice(start, start + params.pageSize).map((u) => userSchema.parse(u));
  return { items, total };
}

export function useUsers(params: UserListParams) {
  return useQuery({
    queryKey: ["users", params], // params가 바뀌면 자동으로 다시 요청
    queryFn: () => fetchUsers(params),
    placeholderData: keepPreviousData, // 페이지 넘길 때 깜빡임 방지
  });
}
