import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Plus } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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

import { type CreateUserResult, useCreateUser, useTenancyOptions } from "../api/users";
import { type CreateUserInput, createUserSchema, userRoleSchema } from "../schemas/user";

// Role은 백엔드 enum과 중복하지 않도록 스키마에서 파생(단일 소스).
const ROLES = userRoleSchema.options;
// 직급은 백엔드에서 free-form 문자열이라 검증 enum이 없다. 입력 편의용 UI 목록.
const POSITIONS = ["사원", "주임", "대리", "과장", "차장", "부장", "이사"] as const;

const DEFAULT: CreateUserInput = {
  employeeNumber: "",
  name: "",
  email: "",
  tenancyCode: "",
  role: "BRANCH_STAFF",
  position: "",
  pwMode: "auto",
  password: "",
};

/** axios 에러 본문의 백엔드 코드(USER_DUPLICATE_*) 추출. */
function errorCode(e: unknown): string | undefined {
  if (typeof e === "object" && e !== null && "response" in e) {
    return (e as { response?: { data?: { code?: string } } }).response?.data?.code;
  }
  return undefined;
}

export function UserCreateModal() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<CreateUserResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const { mutateAsync, isPending } = useCreateUser();
  const { data: tenancyOptions = [] } = useTenancyOptions();

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: DEFAULT,
  });

  const role = useWatch({ control, name: "role" });
  const tenancyCode = useWatch({ control, name: "tenancyCode" });
  const position = useWatch({ control, name: "position" });
  const pwMode = useWatch({ control, name: "pwMode" });

  // 모달이 닫히면 폼·결과 초기화 (effect 대신 핸들러에서 처리)
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      reset(DEFAULT);
      setResult(null);
      setCopied(false);
      setCopyFailed(false);
    }
  };

  const onSubmit = async (values: CreateUserInput) => {
    try {
      const res = await mutateAsync(values);
      if (res.tempPassword) {
        setResult(res); // 자동 발급 → 임시비번 안내 화면으로 전환
      } else {
        handleOpenChange(false); // 직접 입력 → 바로 닫기
      }
    } catch (e) {
      const code = errorCode(e);
      if (code === "USER_DUPLICATE_EMPLOYEE_NUMBER") {
        setError("employeeNumber", { message: "이미 존재하는 사번입니다" });
      } else if (code === "USER_DUPLICATE_EMAIL") {
        setError("email", { message: "이미 존재하는 이메일입니다" });
      } else {
        setError("root", { message: "등록에 실패했습니다. 잠시 후 다시 시도해주세요." });
      }
    }
  };

  const copyTemp = async () => {
    if (!result?.tempPassword) return;
    try {
      await navigator.clipboard.writeText(result.tempPassword);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      // 비보안 컨텍스트/미지원 브라우저 — 비번은 화면에 그대로 보이므로 수동 복사 가능.
      setCopyFailed(true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button className="gap-1.5">
            <Plus className="size-4" />
            사용자 추가
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>사용자 추가</DialogTitle>
        </DialogHeader>

        {result ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              <span className="font-medium">{result.name}</span>({result.employeeNumber}) 등록 완료.
              PENDING 상태로 생성되어 첫 로그인 시 비밀번호 변경이 강제됩니다.
            </p>
            <div className="rounded-lg border bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">초기 임시 비밀번호</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <code className="text-sm font-medium">{result.tempPassword}</code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={copyTemp}
                >
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                  {copied ? "복사됨" : "복사"}
                </Button>
              </div>
            </div>
            {copyFailed && (
              <p className="text-xs text-destructive">
                자동 복사에 실패했습니다. 위 비밀번호를 직접 복사하세요.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              이 비밀번호는 지금만 확인할 수 있습니다. 사용자에게 안전하게 전달하세요.
            </p>
            <DialogFooter>
              <Button type="button" onClick={() => handleOpenChange(false)}>
                닫기
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="u-emp">사번 *</FieldLabel>
                <Input id="u-emp" placeholder="HMC0096" {...register("employeeNumber")} />
                <FieldError errors={[errors.employeeNumber]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="u-name">이름 *</FieldLabel>
                <Input id="u-name" placeholder="홍길동" {...register("name")} />
                <FieldError errors={[errors.name]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="u-email">이메일 *</FieldLabel>
                <Input
                  id="u-email"
                  type="email"
                  placeholder="name@hyundaiparts.com"
                  {...register("email")}
                />
                <FieldError errors={[errors.email]} />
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
              <Field>
                <FieldLabel>Role *</FieldLabel>
                <Select
                  value={role}
                  onValueChange={(v) =>
                    setValue("role", v as CreateUserInput["role"], { shouldValidate: true })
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
            </div>

            <Field>
              <FieldLabel>초기 비밀번호 발급 방식</FieldLabel>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={pwMode === "auto" ? "default" : "outline"}
                  size="sm"
                  className="flex-1"
                  onClick={() => setValue("pwMode", "auto", { shouldValidate: true })}
                >
                  자동 발급
                </Button>
                <Button
                  type="button"
                  variant={pwMode === "manual" ? "default" : "outline"}
                  size="sm"
                  className="flex-1"
                  onClick={() => setValue("pwMode", "manual", { shouldValidate: true })}
                >
                  직접 입력
                </Button>
              </div>
              {pwMode === "manual" && (
                <>
                  <Input
                    type="password"
                    placeholder="초기 비밀번호"
                    className="mt-2"
                    {...register("password")}
                  />
                  <FieldError errors={[errors.password]} />
                </>
              )}
            </Field>

            {errors.root && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {errors.root.message}
              </p>
            )}

            <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              등록 후 첫 로그인 시 비밀번호 변경이 강제됩니다.
            </p>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                취소
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "등록 중…" : "등록"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
