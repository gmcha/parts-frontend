import { z } from "zod";

export const userRoleSchema = z.enum([
  "ADMIN",
  "HQ_MANAGER",
  "HQ_STAFF",
  "BRANCH_MANAGER",
  "BRANCH_STAFF",
]);

export const userStatusSchema = z.enum(["ACTIVE", "PENDING", "SUSPENDED"]);

export const userSchema = z.object({
  id: z.string(),
  employeeNo: z.string(), // 사번
  name: z.string(),
  email: z.string().email(),
  branch: z.string(), // 소속
  role: userRoleSchema,
  status: userStatusSchema,
  joinedAt: z.string(), // 가입일 (YYYY-MM-DD)
});

export type User = z.infer<typeof userSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
export type UserStatus = z.infer<typeof userStatusSchema>;
