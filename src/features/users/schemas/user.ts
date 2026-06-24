import { z } from "zod";

export const userRoleSchema = z.enum([
  "ADMIN",
  "HQ_MANAGER",
  "HQ_STAFF",
  "BRANCH_MANAGER",
  "BRANCH_STAFF",
]);

/** 역할 한글 라벨. */
export const USER_ROLE_LABEL: Record<z.infer<typeof userRoleSchema>, string> = {
  ADMIN: "관리자",
  HQ_MANAGER: "본사 매니저",
  HQ_STAFF: "본사 직원",
  BRANCH_MANAGER: "지점 매니저",
  BRANCH_STAFF: "지점 직원",
};

export const userStatusSchema = z.enum(["ACTIVE", "PENDING", "SUSPENDED"]);

/** 상태 한글 라벨. PENDING은 활성/비활성 어느 쪽도 아닌 첫 로그인 대기 상태. */
export const USER_STATUS_LABEL: Record<z.infer<typeof userStatusSchema>, string> = {
  ACTIVE: "활성",
  PENDING: "대기",
  SUSPENDED: "비활성",
};

export const tenancyTypeSchema = z.enum(["HQ", "BRANCH"]);

export const userSchema = z.object({
  id: z.string(),
  employeeNumber: z.string(), // 사번
  name: z.string(),
  email: z.string(),
  position: z.string().nullable(), // 직급 (null 가능)
  role: userRoleSchema,
  tenancyType: z.string(), // "HQ" | "BRANCH"
  tenancyCode: z.string(), // 소속 코드 (WH-BR-001 / WH-HQ-001)
  status: userStatusSchema,
  createdAt: z.string(), // ISO datetime
});

export type User = z.infer<typeof userSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
export type UserStatus = z.infer<typeof userStatusSchema>;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/; // 8자+ 영문+숫자 (백엔드 정책과 동일)

/** 사용자 추가 모달 폼. password는 직접 입력(pwMode="manual") 시에만 필수·정책 검증. */
export const createUserSchema = z
  .object({
    employeeNumber: z.string().trim().min(1, "사번을 입력하세요"),
    name: z.string().trim().min(1, "이름을 입력하세요"),
    email: z
      .string()
      .trim()
      .min(1, "이메일을 입력하세요")
      .refine((v) => EMAIL_RE.test(v), "올바른 이메일 형식이 아닙니다"),
    tenancyCode: z.string().min(1, "소속을 선택하세요"),
    role: userRoleSchema,
    position: z.string().optional(),
    pwMode: z.enum(["auto", "manual"]),
    password: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.pwMode === "manual" && !PASSWORD_RE.test(v.password ?? "")) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "8자 이상이며 영문과 숫자를 포함해야 합니다",
      });
    }
  });

export type CreateUserInput = z.infer<typeof createUserSchema>;

/** 사용자 정보 수정 폼 (ADMIN). 이메일·사번은 불변이라 폼에 없음. */
export const editUserSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력하세요"),
  position: z.string().optional(),
  role: userRoleSchema,
  status: userStatusSchema,
  tenancyCode: z.string().min(1, "소속을 선택하세요"),
});

export type EditUserInput = z.infer<typeof editUserSchema>;
