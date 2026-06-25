import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";

import { FormSection } from "@/components/common/FormSection";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CHAT_PREFILL_STATE_KEY } from "@/features/chat/schemas/action";
import { getApiErrorMessage } from "@/lib/apiError";

import { useCreateWarehouse } from "../api/warehouseMutations";
import type { CreateWarehouseInput, WarehouseType } from "../schemas/warehouse";
import {
  createWarehouseSchema,
  WAREHOUSE_TYPE_LABEL,
  warehouseTypeSchema,
} from "../schemas/warehouse";

const DEFAULT_VALUES: CreateWarehouseInput = {
  code: "",
  name: "",
  type: "DEALER",
  address: "",
};

/** 창고 추가 전용 페이지 (/warehouses/new). 완료·취소 시 목록으로. */
export function WarehouseCreatePage() {
  const navigate = useNavigate();
  const { mutateAsync, isPending, error } = useCreateWarehouse();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<CreateWarehouseInput>({
    resolver: zodResolver(createWarehouseSchema),
    defaultValues: DEFAULT_VALUES,
  });

  // 챗봇 액션의 prefill(nav state)을 받아 폼을 채운다(마운트 1회). 사용자가 확인·수정 후 제출한다.
  const location = useLocation();
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (prefillApplied.current) return;
    const state = location.state as Record<string, unknown> | null;
    const prefill = state?.[CHAT_PREFILL_STATE_KEY] as
      | { code?: string; name?: string; address?: string; type?: string }
      | undefined;
    if (!prefill) return;
    prefillApplied.current = true;
    if (prefill.code) setValue("code", prefill.code, { shouldValidate: true });
    if (prefill.name) setValue("name", prefill.name, { shouldValidate: true });
    if (prefill.address) setValue("address", prefill.address, { shouldValidate: true });
    // type은 dropdown enum이므로 유효값(HQ/DEALER)일 때만 적용. 그 외 값은 기본값 유지.
    const parsedType = warehouseTypeSchema.safeParse(prefill.type);
    if (parsedType.success) setValue("type", parsedType.data, { shouldValidate: true });
  }, [location.state, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutateAsync(values);
      navigate("/warehouses");
    } catch {
      // 실패 메시지는 아래 배너에서 표시
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          to="/warehouses"
          aria-label="목록으로"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <div>
          <p className="text-sm text-muted-foreground">
            공통 정보 ›{" "}
            <Link to="/warehouses" className="hover:underline">
              창고 마스터
            </Link>{" "}
            › 창고 추가
          </p>
          <h1 className="mt-1 text-2xl font-bold">창고 추가</h1>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <form onSubmit={onSubmit} className="flex flex-col">
          <FormSection title="기본 정보" description="창고 코드·유형은 등록 후 변경할 수 없습니다.">
            <Field>
              <FieldLabel htmlFor="wh-code">창고 코드 *</FieldLabel>
              <Input id="wh-code" placeholder="WH-SE-001" {...register("code")} />
              <FieldError errors={[errors.code]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="wh-type">유형 *</FieldLabel>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="wh-type" className="w-full">
                      <SelectValue>{(v: WarehouseType) => WAREHOUSE_TYPE_LABEL[v]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HQ">{WAREHOUSE_TYPE_LABEL.HQ}</SelectItem>
                      <SelectItem value="DEALER">{WAREHOUSE_TYPE_LABEL.DEALER}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.type]} />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="wh-name">창고명 *</FieldLabel>
              <Input id="wh-name" placeholder="서울 1창고" {...register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="wh-address">주소 *</FieldLabel>
              <Input id="wh-address" placeholder="서울 강남구 …" {...register("address")} />
              <FieldError errors={[errors.address]} />
            </Field>
          </FormSection>

          {error && <p className="mt-2 text-sm text-destructive">{getApiErrorMessage(error)}</p>}

          <div className="mt-6 flex justify-end gap-2 border-t pt-6">
            <Button type="button" variant="outline" onClick={() => navigate("/warehouses")}>
              목록으로
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "추가 중…" : "추가"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
