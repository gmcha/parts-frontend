import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSession } from "@/features/auth/api/session";

import { useResetUserPassword, useUpdateUser } from "../api/users";
import {
  type EditUserInput,
  editUserSchema,
  type User,
  userRoleSchema,
  userStatusSchema,
} from "../schemas/user";

const ROLES = userRoleSchema.options;
const STATUSES = userStatusSchema.options;
const POSITIONS = ["사원", "주임", "대리", "과장", "차장", "부장", "이사"] as const;

interface Props {
  user: User;
  tenancyOptions: string[];
  onClose: () => void;
}

export function UserEditModal({ user, tenancyOptions, onClose }: Props) {
  const { mutateAsync, isPending } = useUpdateUser();
  const resetPw = useResetUserPassword();
  const { data: sessionUser } = useSession();
  const [tempPw, setTempPw] = useState<string | null>(null);

  // 본인 계정은 비밀번호 초기화 차단 — 스스로 PENDING 전환해 잠그는 사고 방지(본인은 AU-02로 변경).
  const isSelf = !!sessionUser && sessionUser.id === user.id;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm<EditUserInput>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: user.name,
      position: user.position ?? "",
      role: user.role,
      status: user.status,
      tenancyCode: user.tenancyCode,
    },
  });

  const role = useWatch({ control, name: "role" });
  const status = useWatch({ control, name: "status" });
  const position = useWatch({ control, name: "position" });
  const tenancyCode = useWatch({ control, name: "tenancyCode" });

  const onSubmit = async (values: EditUserInput) => {
    try {
      await mutateAsync({ id: user.id, input: values });
      onClose();
    } catch {
      setError("root", { message: "저장에 실패했습니다. 잠시 후 다시 시도해주세요." });
    }
  };

  const onResetPw = async () => {
    try {
      const pw = await resetPw.mutateAsync(user.id);
      setTempPw(pw);
    } catch {
      setError("root", { message: "비밀번호 초기화에 실패했습니다." });
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>사용자 정보 수정</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel>사번</FieldLabel>
              <Input value={user.employeeNumber} disabled className="bg-muted/50" />
            </Field>
            <Field>
              <FieldLabel>이메일</FieldLabel>
              <Input value={user.email} disabled className="bg-muted/50" />
            </Field>
            <Field>
              <FieldLabel htmlFor="e-name">이름 *</FieldLabel>
              <Input id="e-name" {...register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field>
              <FieldLabel>직급</FieldLabel>
              <Select value={position ?? ""} onValueChange={(v) => setValue("position", v ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="직급 선택" />
                </SelectTrigger>
                <SelectContent>
                  {POSITIONS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Role *</FieldLabel>
              <Select
                value={role}
                onValueChange={(v) =>
                  setValue("role", v as EditUserInput["role"], { shouldValidate: true })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>상태 *</FieldLabel>
              <Select
                value={status}
                onValueChange={(v) =>
                  setValue("status", v as EditUserInput["status"], { shouldValidate: true })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>소속 *</FieldLabel>
              <Select
                value={tenancyCode}
                onValueChange={(v) => setValue("tenancyCode", v ?? "", { shouldValidate: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="소속 선택" />
                </SelectTrigger>
                <SelectContent>
                  {tenancyOptions.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError errors={[errors.tenancyCode]} />
            </Field>
          </div>

          {/* 비밀번호 초기화 */}
          <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
            <div className="text-xs">
              {tempPw ? (
                <span>
                  임시 비밀번호: <code className="font-medium">{tempPw}</code> (계정 대기 전환)
                </span>
              ) : isSelf ? (
                <span className="text-muted-foreground">
                  본인 계정은 여기서 초기화할 수 없습니다. 마이페이지에서 직접 변경하세요.
                </span>
              ) : (
                <span className="text-muted-foreground">
                  비밀번호 초기화 시 임시비번 발급 + 첫 로그인 변경 강제
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={onResetPw}
              disabled={resetPw.isPending || isSelf}
            >
              <KeyRound className="size-4" />
              {resetPw.isPending ? "초기화 중…" : "비밀번호 초기화"}
            </Button>
          </div>

          {errors.root && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {errors.root.message}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              취소
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "저장 중…" : "저장"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
