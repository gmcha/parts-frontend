import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";

import { FormSection } from "@/components/common/FormSection";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CHAT_PREFILL_STATE_KEY } from "@/features/chat/schemas/action";
import { getApiErrorMessage } from "@/lib/apiError";

import { useCreateVendor } from "../api/vendorMutations";
import type { CreateVendorInput } from "../schemas/vendor";
import { createVendorSchema } from "../schemas/vendor";

const DEFAULT_VALUES: CreateVendorInput = {
  name: "",
  ceo: "",
  phone: "",
  address: "",
};

/** 공급사 추가 전용 페이지 (/vendors/new). 완료·취소 시 목록으로. */
export function VendorCreatePage() {
  const navigate = useNavigate();
  const { mutateAsync, isPending, error } = useCreateVendor();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CreateVendorInput>({
    resolver: zodResolver(createVendorSchema),
    defaultValues: DEFAULT_VALUES,
  });

  // 챗봇 액션의 prefill(nav state)을 받아 폼을 채운다(마운트 1회). 사용자가 확인·수정 후 제출한다.
  const location = useLocation();
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (prefillApplied.current) return;
    const state = location.state as Record<string, unknown> | null;
    const prefill = state?.[CHAT_PREFILL_STATE_KEY] as Partial<CreateVendorInput> | undefined;
    if (!prefill) return;
    prefillApplied.current = true;
    if (prefill.name) setValue("name", prefill.name, { shouldValidate: true });
    if (prefill.ceo) setValue("ceo", prefill.ceo, { shouldValidate: true });
    if (prefill.phone) setValue("phone", prefill.phone, { shouldValidate: true });
    if (prefill.address) setValue("address", prefill.address, { shouldValidate: true });
  }, [location.state, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutateAsync(values);
      navigate("/vendors");
    } catch {
      // 실패 메시지는 아래 배너에서 표시
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          to="/vendors"
          aria-label="목록으로"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <div>
          <p className="text-sm text-muted-foreground">
            공통 정보 ›{" "}
            <Link to="/vendors" className="hover:underline">
              공급사 마스터
            </Link>{" "}
            › 공급사 추가
          </p>
          <h1 className="mt-1 text-2xl font-bold">공급사 추가</h1>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <form onSubmit={onSubmit} className="flex flex-col">
          <FormSection
            title="기본 정보"
            description="공급사명과 대표자 정보입니다. 코드는 자동 생성됩니다."
          >
            <Field>
              <FieldLabel htmlFor="vendor-code">
                공급사코드
                <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
                  자동 생성
                </span>
              </FieldLabel>
              <Input
                id="vendor-code"
                value="VD-"
                disabled
                className="bg-muted/50 text-muted-foreground"
              />
              <FieldDescription>생성 시 자동 생성됩니다.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="vendor-name">공급사명 *</FieldLabel>
              <Input id="vendor-name" placeholder="(주)OO산업" {...register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="vendor-ceo">대표자 *</FieldLabel>
              <Input id="vendor-ceo" placeholder="대표자명" {...register("ceo")} />
              <FieldError errors={[errors.ceo]} />
            </Field>
          </FormSection>

          <FormSection title="연락처" description="주문·정산 시 사용하는 대표 연락처입니다.">
            <Field>
              <FieldLabel htmlFor="vendor-phone">대표 전화 *</FieldLabel>
              <Input id="vendor-phone" placeholder="02-0000-0000" {...register("phone")} />
              <FieldError errors={[errors.phone]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="vendor-address">주소 *</FieldLabel>
              <Input id="vendor-address" placeholder="주소 검색" {...register("address")} />
              <FieldError errors={[errors.address]} />
            </Field>
          </FormSection>

          <p className="mt-4 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            등록 후 공급 품목은 상세 화면에서 추가하실 수 있습니다.
          </p>

          {error && <p className="mt-2 text-sm text-destructive">{getApiErrorMessage(error)}</p>}

          <div className="mt-6 flex justify-end gap-2 border-t pt-6">
            <Button type="button" variant="outline" onClick={() => navigate("/vendors")}>
              목록으로
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "등록 중…" : "등록"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
