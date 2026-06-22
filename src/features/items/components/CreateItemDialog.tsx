import { zodResolver } from "@hookform/resolvers/zod";
import { NotebookPen, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { type DefaultValues, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/apiError";

import { useCreateItem } from "../api/itemMutations";
import { useItemCategories, useItemUnits } from "../api/itemOptions";
import type { CreateItemInput } from "../schemas/item";
import { createItemSchema } from "../schemas/item";

// 숫자 필드는 빈 값으로 두고 placeholder("0")만 보이게 한다 (submit 시 NaN → zod 에러).
const DEFAULT_VALUES: DefaultValues<CreateItemInput> = {
  sku: "",
  name: "",
  category: "",
  unit: "",
  safetyStock: undefined,
  unitPrice: undefined,
};

export function CreateItemDialog() {
  const [open, setOpen] = useState(false);

  const create = useCreateItem();
  const { data: categories = [] } = useItemCategories();
  const { data: units = [] } = useItemUnits();

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateItemInput>({
    resolver: zodResolver(createItemSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const category = useWatch({ control, name: "category" });
  const unit = useWatch({ control, name: "unit" });

  // 모달이 닫히면 폼·에러 초기화.
  // deps는 open만 — create는 매 렌더 새 객체라 넣으면 무한 루프(Maximum update depth), reset은 안정 참조.
  useEffect(() => {
    if (!open) {
      reset(DEFAULT_VALUES);
      create.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await create.mutateAsync(values);
      setOpen(false);
    } catch {
      // 실패 메시지는 아래 에러 배너(create.error)에서 표시
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-1.5">
            <Plus className="size-4" />
            부품 추가
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>부품 추가</DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <FieldGroup className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="item-sku">부품코드 (SKU) *</FieldLabel>
              <div className="relative">
                <NotebookPen className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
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
          </FieldGroup>

          {create.error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {getApiErrorMessage(create.error)}
            </div>
          )}

          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            ⓘ 등록 후 창고별 재고를 추가하실 수 있습니다.
          </p>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              취소
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "등록 중…" : "등록"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
