import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, NotebookPen } from "lucide-react";
import { useEffect, useRef } from "react";
import { type DefaultValues, useForm, useWatch } from "react-hook-form";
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

import { useCreateItem } from "../api/itemMutations";
import { useItemCategories, useItemUnits } from "../api/itemOptions";
import type { CreateItemInput } from "../schemas/item";
import { createItemSchema } from "../schemas/item";

const DEFAULT_VALUES: DefaultValues<CreateItemInput> = {
  sku: "",
  name: "",
  category: "",
  unit: "",
  safetyStock: undefined,
  unitPrice: undefined,
};

/** 부품 추가 전용 페이지 (/items/new). 완료·취소 시 목록으로. */
export function ItemCreatePage() {
  const navigate = useNavigate();
  const create = useCreateItem();
  const { data: categories = [] } = useItemCategories();
  const { data: units = [] } = useItemUnits();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CreateItemInput>({
    resolver: zodResolver(createItemSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const category = useWatch({ control, name: "category" });
  const unit = useWatch({ control, name: "unit" });

  // 챗봇 액션의 prefill(nav state)을 받아 폼을 채운다(마운트 1회). 사용자가 확인·수정 후 제출한다.
  // sku는 신규 부품이라 사용자 입력 — prefill하지 않는다.
  const location = useLocation();
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (prefillApplied.current) return;
    const state = location.state as Record<string, unknown> | null;
    const prefill = state?.[CHAT_PREFILL_STATE_KEY] as
      | {
          name?: string;
          safetyStock?: number;
          unitPrice?: number;
          category?: string;
          unit?: string;
        }
      | undefined;
    if (!prefill) return;
    // 카테고리·단위 선택지는 비동기 로드 — 매핑이 필요한데 아직 비어 있으면 로드 후 다시 시도한다.
    const needsOptions = Boolean(prefill.category) || Boolean(prefill.unit);
    if (needsOptions && categories.length === 0 && units.length === 0) return;
    prefillApplied.current = true;
    if (prefill.name) setValue("name", prefill.name);
    if (typeof prefill.safetyStock === "number")
      setValue("safetyStock", prefill.safetyStock, { shouldValidate: true });
    if (typeof prefill.unitPrice === "number")
      setValue("unitPrice", prefill.unitPrice, { shouldValidate: true });
    // 카테고리·단위는 서버 선택지에 있는 값일 때만 세팅(없으면 사용자가 드롭다운에서 직접 선택).
    if (prefill.category && categories.includes(prefill.category))
      setValue("category", prefill.category, { shouldValidate: true });
    if (prefill.unit && units.includes(prefill.unit))
      setValue("unit", prefill.unit, { shouldValidate: true });
  }, [location.state, setValue, categories, units]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await create.mutateAsync(values);
      navigate("/items");
    } catch {
      // 실패 메시지는 아래 에러 배너에서 표시
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          to="/items"
          aria-label="목록으로"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <div>
          <p className="text-sm text-muted-foreground">
            공통 정보 ›{" "}
            <Link to="/items" className="hover:underline">
              부품 마스터
            </Link>{" "}
            › 부품 추가
          </p>
          <h1 className="mt-1 text-2xl font-bold">부품 추가</h1>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <form onSubmit={onSubmit} className="flex flex-col">
          <FormSection title="기본 정보" description="부품을 식별하는 코드·이름과 분류·단위입니다.">
            <Field>
              <FieldLabel htmlFor="item-sku">부품코드 (SKU) *</FieldLabel>
              <div className="relative">
                <NotebookPen className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="item-sku"
                  placeholder="HMC-XX-00000"
                  className="pl-9"
                  {...register("sku")}
                />
              </div>
              <FieldError errors={[errors.sku]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="item-name">부품명 *</FieldLabel>
              <Input
                id="item-name"
                placeholder="엔진오일 필터 (2.0L gasoline)"
                {...register("name")}
              />
              <FieldError errors={[errors.name]} />
            </Field>

            <Field>
              <FieldLabel>카테고리 *</FieldLabel>
              <Select
                value={category}
                onValueChange={(v) => setValue("category", v ?? "", { shouldValidate: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="카테고리 선택" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError errors={[errors.category]} />
            </Field>

            <Field>
              <FieldLabel>단위 *</FieldLabel>
              <Select
                value={unit}
                onValueChange={(v) => setValue("unit", v ?? "", { shouldValidate: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="단위 선택" />
                </SelectTrigger>
                <SelectContent>
                  {units.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError errors={[errors.unit]} />
            </Field>
          </FormSection>

          <FormSection
            title="재고·가격"
            description="안전재고 기준 미만이면 부족 재고로 표시됩니다."
          >
            <Field>
              <FieldLabel htmlFor="item-safety-stock">안전재고 기준 *</FieldLabel>
              <Input
                id="item-safety-stock"
                type="number"
                min={0}
                placeholder="0"
                {...register("safetyStock", { valueAsNumber: true })}
              />
              <FieldError errors={[errors.safetyStock]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="item-unit-price">단위 가격 (원) *</FieldLabel>
              <Input
                id="item-unit-price"
                type="number"
                min={1}
                placeholder="0"
                {...register("unitPrice", { valueAsNumber: true })}
              />
              <FieldError errors={[errors.unitPrice]} />
            </Field>
          </FormSection>

          {create.error && (
            <div className="mt-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {getApiErrorMessage(create.error)}
            </div>
          )}

          <p className="mt-4 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            ⓘ 등록 후 창고별 재고를 추가하실 수 있습니다.
          </p>

          <div className="mt-6 flex justify-end gap-2 border-t pt-6">
            <Button type="button" variant="outline" onClick={() => navigate("/items")}>
              목록으로
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "등록 중…" : "등록"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
