import { zodResolver } from "@hookform/resolvers/zod";
import { Check, X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { type ChangePasswordInput, changePasswordSchema, useChangePassword } from "../api/password";

function errorCode(e: unknown): string | undefined {
  if (typeof e === "object" && e !== null && "response" in e) {
    return (e as { response?: { data?: { code?: string } } }).response?.data?.code;
  }
  return undefined;
}

function Rule({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li
      className={`flex items-center gap-1.5 ${ok ? "text-emerald-600" : "text-muted-foreground"}`}
    >
      {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
      {label}
    </li>
  );
}

/**
 * 첫 로그인(PENDING) 강제 비밀번호 변경 화면. 취소 없음, 다른 화면 진입 차단(RequireAuth가 렌더).
 * 성공 시 서버가 ACTIVE로 전환하고 세션이 무효화되어 가드가 보호 라우트를 연다.
 */
export function ForcedPasswordChange() {
  const { mutateAsync, isPending } = useChangePassword();

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const currentPassword = useWatch({ control, name: "currentPassword" });
  const newPassword = useWatch({ control, name: "newPassword" });
  const confirmPassword = useWatch({ control, name: "confirmPassword" });

  const rules = {
    length: newPassword.length >= 8,
    letter: /[A-Za-z]/.test(newPassword),
    digit: /\d/.test(newPassword),
    different: newPassword.length > 0 && newPassword !== currentPassword,
    match: confirmPassword.length > 0 && newPassword === confirmPassword,
  };

  const onSubmit = async (values: ChangePasswordInput) => {
    try {
      await mutateAsync(values);
      // 성공 → 세션 무효화로 status ACTIVE 반영 → RequireAuth가 Outlet 렌더
    } catch (e) {
      const code = errorCode(e);
      if (code === "AUTH_UNAUTHORIZED") {
        setError("currentPassword", { message: "현재 비밀번호가 일치하지 않습니다" });
      } else if (code === "AUTH_SAME_PASSWORD") {
        setError("newPassword", { message: "현재 비밀번호와 달라야 합니다" });
      } else if (code === "AUTH_WEAK_PASSWORD") {
        setError("newPassword", { message: "8자 이상이며 영문과 숫자를 포함해야 합니다" });
      } else {
        setError("root", { message: "일시적 오류입니다. 잠시 후 다시 시도해주세요." });
      }
    }
  };

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-sm">
        <h1 className="text-xl font-bold">비밀번호 변경</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          첫 로그인입니다. 계속하려면 새 비밀번호로 변경하세요.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="cur-pw">현재 비밀번호</FieldLabel>
            <Input
              id="cur-pw"
              type="password"
              autoComplete="current-password"
              {...register("currentPassword")}
            />
            <FieldError errors={[errors.currentPassword]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="new-pw">새 비밀번호</FieldLabel>
            <Input
              id="new-pw"
              type="password"
              autoComplete="new-password"
              {...register("newPassword")}
            />
            <FieldError errors={[errors.newPassword]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="confirm-pw">새 비밀번호 확인</FieldLabel>
            <Input
              id="confirm-pw"
              type="password"
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
            <FieldError errors={[errors.confirmPassword]} />
          </Field>

          <ul className="flex flex-col gap-1 rounded-lg bg-muted/40 px-3 py-2 text-xs">
            <Rule ok={rules.length} label="8자 이상" />
            <Rule ok={rules.letter} label="영문 포함" />
            <Rule ok={rules.digit} label="숫자 포함" />
            <Rule ok={rules.different} label="현재 비밀번호와 다름" />
            <Rule ok={rules.match} label="새 비밀번호 확인 일치" />
          </ul>

          {errors.root && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {errors.root.message}
            </p>
          )}

          <Button type="submit" disabled={isPending} className="mt-2">
            {isPending ? "변경 중…" : "비밀번호 변경"}
          </Button>
        </form>
      </div>
    </div>
  );
}
