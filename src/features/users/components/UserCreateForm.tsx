import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useLocation } from "react-router";

import { FormSection } from "@/components/common/FormSection";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CHAT_PREFILL_STATE_KEY } from "@/features/chat/schemas/action";
import { useWarehouses } from "@/features/inventory/api/warehouses";

import { type CreateUserResult, useCreateUser } from "../api/users";
import {
  type CreateUserInput,
  createUserSchema,
  USER_ROLE_LABEL,
  userRoleSchema,
} from "../schemas/user";

// Role은 백엔드 enum과 중복하지 않도록 스키마에서 파생(단일 소스).
const ROLES = userRoleSchema.options;
// 직급은 백엔드에서 free-form 문자열이라 검증 enum이 없다. 입력 편의용 UI 목록.
const POSITIONS = ["사원", "주임", "대리", "과장", "차장", "부장", "이사"] as const;

// 역할 → 소속 창고 유형. 본사(ADMIN·HQ_*)=HQ, 지점(BRANCH_*)=DEALER.
function warehouseTypeOfRole(role: CreateUserInput["role"]): "HQ" | "DEALER" {
  return role.startsWith("BRANCH") ? "DEALER" : "HQ";
}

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

/**
 * 사용자 등록 폼 — 모달(UserCreateModal)·전용 페이지(UserCreatePage) 공용.
 * 자동발급이면 임시비번 안내 화면으로 전환하고, 그 외엔 onDone()으로 종료를 위임한다.
 * - onDone: 취소/완료(닫기) 시 호출 (모달=닫기, 페이지=목록으로 이동).
 * - cancelLabel: 취소 버튼 문구 (페이지에선 "목록으로" 등으로 덮어쓴다).
 */
export function UserCreateForm({
  onDone,
  cancelLabel = "취소",
  variant = "modal",
}: {
  onDone: () => void;
  cancelLabel?: string;
  /** modal=컴팩트 그리드(기본), page=큰 화면용 섹션 분할 레이아웃. */
  variant?: "modal" | "page";
}) {
  const [result, setResult] = useState<CreateUserResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const { mutateAsync, isPending } = useCreateUser();
  // 소속(tenancyCode) == 창고코드. 창고 마스터에서 전체 지점·본사를 받아 "지점명(코드)"로 노출.
  // 역할↔소속 유형 필터를 위해 type을 가진 전체 창고(useWarehouses)를 쓴다(경량 options엔 type 없음).
  const { data: allWarehouses = [] } = useWarehouses();
  const activeWarehouses = allWarehouses.filter((w) => w.active);
  const tenancyCodes = activeWarehouses.map((w) => w.code);

  const {
    register,
    handleSubmit,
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

  // 역할 → 소속 단방향 필터. 역할은 항상 전체(ADMIN 포함) 선택 가능하게 두고,
  // 소속 목록만 역할 유형(본사/지점)에 맞춰 좁힌다. 역할을 바꾸면 안 맞는 소속만 비운다.
  // (양쪽을 다 잠그면 지점 → 본사 전환이 막혀 데드락 → 소속 한쪽만 필터)
  const selectedWarehouse = activeWarehouses.find((w) => w.code === tenancyCode);
  const warehouseChoices = activeWarehouses.filter((w) => w.type === warehouseTypeOfRole(role));

  // 역할 변경 — 유형이 바뀌어 현재 소속이 안 맞으면 소속을 비운다.
  const changeRole = (next: CreateUserInput["role"]) => {
    setValue("role", next, { shouldValidate: true });
    if (selectedWarehouse && selectedWarehouse.type !== warehouseTypeOfRole(next)) {
      setValue("tenancyCode", "", { shouldValidate: true });
    }
  };

  // 챗봇 액션의 prefill(nav state)을 받아 폼을 채운다(마운트 1회). 비밀번호는 절대 채우지 않는다.
  const location = useLocation();
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (prefillApplied.current) return;
    const state = location.state as Record<string, unknown> | null;
    const prefill = state?.[CHAT_PREFILL_STATE_KEY] as
      | {
          employeeNumber?: string;
          name?: string;
          email?: string;
          tenancyCode?: string;
          role?: string;
          position?: string;
        }
      | undefined;
    if (!prefill) return;
    // 소속 옵션은 비동기로 늦게 도착할 수 있어, tenancyCode가 있으면 옵션이 채워질 때까지 적용을 미룬다.
    if (prefill.tenancyCode && tenancyCodes.length === 0) return;
    prefillApplied.current = true;
    // 자유 텍스트 필드는 present하면 그대로 채운다.
    if (prefill.employeeNumber) setValue("employeeNumber", prefill.employeeNumber);
    if (prefill.name) setValue("name", prefill.name);
    if (prefill.email) setValue("email", prefill.email);
    // 드롭다운 필드는 유효한 선택지일 때만 채운다(아니면 기본값 유지).
    if (prefill.tenancyCode && tenancyCodes.includes(prefill.tenancyCode)) {
      setValue("tenancyCode", prefill.tenancyCode, { shouldValidate: true });
    }
    if (prefill.role && (ROLES as readonly string[]).includes(prefill.role)) {
      setValue("role", prefill.role as CreateUserInput["role"], { shouldValidate: true });
    }
    if (prefill.position && (POSITIONS as readonly string[]).includes(prefill.position)) {
      setValue("position", prefill.position);
    }
  }, [location.state, setValue, tenancyCodes]);

  const onSubmit = async (values: CreateUserInput) => {
    try {
      const res = await mutateAsync(values);
      if (res.tempPassword) {
        setResult(res); // 자동 발급 → 임시비번 안내 화면으로 전환
      } else {
        onDone(); // 직접 입력 → 바로 종료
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

  if (result) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm">
          <span className="font-medium">{result.name}</span>({result.employeeNumber}) 등록 완료.
          대기 상태로 생성되어 첫 로그인 시 비밀번호 변경이 강제됩니다.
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
        <div className="flex justify-end">
          <Button type="button" onClick={onDone}>
            닫기
          </Button>
        </div>
      </div>
    );
  }

  // 필드 블록 — 모달/페이지 공용. 래퍼만 variant로 달라진다.
  const basicsFields = (
    <>
      <Field>
        <FieldLabel htmlFor="u-emp">사번 *</FieldLabel>
        <Input id="u-emp" {...register("employeeNumber")} />
        <FieldDescription>예: HMC0096</FieldDescription>
        <FieldError errors={[errors.employeeNumber]} />
      </Field>
      <Field>
        <FieldLabel htmlFor="u-name">이름 *</FieldLabel>
        <Input id="u-name" {...register("name")} />
        <FieldDescription>예: 홍길동</FieldDescription>
        <FieldError errors={[errors.name]} />
      </Field>
      <Field>
        <FieldLabel htmlFor="u-email">이메일 *</FieldLabel>
        <Input id="u-email" type="email" {...register("email")} />
        <FieldDescription>예: name@hyundaiparts.com</FieldDescription>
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
            {warehouseChoices.map((w) => (
              <SelectItem key={w.code} value={w.code}>
                {w.name} ({w.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError errors={[errors.tenancyCode]} />
      </Field>
      <Field>
        <FieldLabel>Role *</FieldLabel>
        <Select value={role} onValueChange={(v) => changeRole(v as CreateUserInput["role"])}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {USER_ROLE_LABEL[r]}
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
    </>
  );

  const passwordField = (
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
  );

  const footer = (
    <>
      {errors.root && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {errors.root.message}
        </p>
      )}
      <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        등록 후 첫 로그인 시 비밀번호 변경이 강제됩니다.
      </p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {cancelLabel}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "등록 중…" : "등록"}
        </Button>
      </div>
    </>
  );

  if (variant === "page") {
    return (
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
        <FormSection title="기본 정보" description="사번·이름·이메일과 소속·권한입니다.">
          {basicsFields}
        </FormSection>
        <FormSection
          title="초기 비밀번호"
          description="자동 발급 시 임시 비밀번호가 생성되어 등록 직후 1회만 표시됩니다."
          fieldsClassName="flex flex-col gap-4"
        >
          {passwordField}
        </FormSection>
        <div className="mt-6 flex flex-col gap-4 border-t pt-6">{footer}</div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{basicsFields}</div>
      {passwordField}
      {footer}
    </form>
  );
}
