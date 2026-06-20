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
  employeeNumber: z.string(), // 사번
  name: z.string(),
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
