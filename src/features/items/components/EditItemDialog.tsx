import { zodResolver } from "@hookform/resolvers/zod";
import { NotebookPen } from "lucide-react";
import { useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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

import { useUpdateItem } from "../api/itemMutations";
import { useItemCategories, useItemUnits } from "../api/itemOptions";
import { useItemBySku } from "../api/items";
import type { EditItemInput } from "../schemas/item";
import { editItemSchema } from "../schemas/item";

interface Props {
  sku: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditItemDialog({ sku, open, onOpenChange }: Props) {
  // 모달이 열렸을 때만 단건 조회 (부품명·기존 값 prefill)
  const { data: item, isLoading, isError, error: fetchError } = useItemBySku(open ? sku : null);
  const update = useUpdateItem();
  const { data: categories = [] } = useItemCategories();
  const { data: units = [] } = useItemUnits();

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<EditItemInput>({
    resolver: zodResolver(editItemSchema),
    defaultValues: { category: "", unit: "", safetyStock: undefined, unitPrice: undefined },
  });

  const category = useWatch({ control, name: "category" });
  const unit = useWatch({ control, name: "unit" });

  // 열린 세션당 1회만 prefill — 편집 중 백그라운드 재조회가 사용자 입력을 덮어쓰지 않게 한다
  const hasPrefilledRef = useRef(false);
  useEffect(() => {
    if (!open) {
      hasPrefilledRef.current = false; // 닫히면 다음 열기 때 다시 채우도록 초기화
      return;
    }
    if (item && !hasPrefilledRef.current) {
      reset({
        category: item.category,
        unit: item.unit,
        safetyStock: item.safetyStock,
        unitPrice: item.unitPrice,
      });
      hasPrefilledRef.current = true;
    }
  }, [open, item, reset]);

  const handleOpenChange = (next: boolean) => {
    if (!next) update.reset(); // 닫을 때 이전 에러 초기화
    onOpenChange(next);
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync({ sku, input: values });
      handleOpenChange(false);
    } catch {
      // 실패 메시지는 아래 에러 배너(update.error)에서 표시
    }
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>부품 수정</DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <FieldGroup className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="edit-item-sku">부품코드 (SKU) *</FieldLabel>
              <div className="relative">
                <NotebookPen className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="edit-item-sku"
                  value={item?.sku ?? ""}
                  disabled
                  className="bg-muted/50 pl-9 text-muted-foreground"
                />
              </div>
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-item-name">부품명 *</FieldLabel>
              <Input
                id="edit-item-name"
                value={item?.name ?? ""}
                disabled
                className="bg-muted/50 text-muted-foreground"
              />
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
              <FieldLabel htmlFor="edit-safety-stock">안전재고 기준 *</FieldLabel>
              <Input
                id="edit-safety-stock"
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
              <FieldLabel htmlFor="edit-unit-price">단위 가격 (원) *</FieldLabel>
              <Input
                id="edit-unit-price"
                type="number"
                min={1}
                placeholder="0"
                {...register("unitPrice", { valueAsNumber: true })}
              />
              <FieldError errors={[errors.unitPrice]} />
            </Field>
          </FieldGroup>

          {isError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {getApiErrorMessage(fetchError)}
            </div>
          )}
          {update.error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {getApiErrorMessage(update.error)}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={!item || isLoading || update.isPending}>
              {update.isPending ? "수정 중…" : "수정"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
