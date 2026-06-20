import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/axios";
import { queryClient } from "@/lib/query-client";

import { SESSION_QUERY_KEY } from "./session";

const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/; // 8자+ 영문+숫자 (백엔드 정책과 동일)

/** 비밀번호 변경 폼. 정책·확인란 일치 검증은 클라이언트에서, 현재 비번 검증은 서버에서. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "현재 비밀번호를 입력하세요"),
    newPassword: z.string().min(1, "새 비밀번호를 입력하세요"),
    confirmPassword: z.string().min(1, "새 비밀번호를 다시 입력하세요"),
  })
  .superRefine((v, ctx) => {
    if (!PASSWORD_RE.test(v.newPassword)) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "8자 이상이며 영문과 숫자를 포함해야 합니다",
      });
    } else if (v.newPassword === v.currentPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "현재 비밀번호와 달라야 합니다",
      });
    }
    if (v.confirmPassword && v.newPassword !== v.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "비밀번호가 일치하지 않습니다",
      });
    }
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/**
 * 비밀번호 변경 (PUT /api/auth/password).
 * 성공 시 세션 무효화 — 강제(PENDING) 모드에서는 서버가 ACTIVE로 전환하므로
 * 세션을 다시 받아오면 가드가 보호 라우트를 열어준다.
 */
export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: ChangePasswordInput) => {
      await api.put("/auth/password", {
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY }),
  });
}
