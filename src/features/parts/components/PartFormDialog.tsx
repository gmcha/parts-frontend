import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactElement } from "react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useCreatePart, useUpdatePart } from "../api/parts";
import type { CreatePartInput, PartDetail } from "../schemas/part";
import { createPartSchema, PART_CATEGORIES } from "../schemas/part";

const EMPTY: CreatePartInput = { name: "", category: "엔진·오일", unit: "EA", safetyStock: 0 };

function toFormValues(part: PartDetail): CreatePartInput {
  return {
    name: part.name,
    category: part.category,
    unit: part.unit,
    safetyStock: part.safetyStock,
  };
}

interface Props {
  mode: "create" | "edit";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  part?: PartDetail; // mode === "edit"일 때 필수
  trigger?: ReactElement; // mode === "create"의 열기 버튼
}

export function PartFormDialog({ mode, open, onOpenChange, part, trigger }: Props) {
  const { mutateAsync: createPart, isPending: isCreating } = useCreatePart();
  const { mutateAsync: updatePart, isPending: isUpdating } = useUpdatePart();
  const isPending = isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<CreatePartInput>({
    resolver: zodResolver(createPartSchema),
    defaultValues: EMPTY,
  });

  // 열릴 때마다 모드에 맞는 초기값으로 리셋
  useEffect(() => {
    if (open) reset(part ? toFormValues(part) : EMPTY);
  }, [open, part, reset]);

  const onSubmit = async (values: CreatePartInput) => {
    if (mode === "edit" && part) {
      await updatePart({ code: part.code, input: values });
    } else {
      await createPart(values);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "부품 수정" : "부품 등록"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="part-code">
                부품코드
                <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
                  {mode === "edit" ? "변경 불가" : "자동 생성"}
                </span>
              </FieldLabel>
              <Input
                id="part-code"
                value={mode === "edit" ? part?.code : "HMC-"}
                disabled
                className="bg-muted/50 text-muted-foreground"
              />
              {mode === "create" && <FieldDescription>등록 시 자동 생성됩니다.</FieldDescription>}
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="part-name">부품명 *</FieldLabel>
              <Input id="part-name" placeholder="예: 엔진오일 필터 (2.0L)" {...register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>

            <Field>
              <FieldLabel>분류 *</FieldLabel>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PART_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.category]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="part-unit">단위 *</FieldLabel>
              <Input id="part-unit" placeholder="EA, SET, L …" {...register("unit")} />
              <FieldError errors={[errors.unit]} />
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="part-safety">안전재고 기준 *</FieldLabel>
              <Input
                id="part-safety"
                type="number"
                min={0}
                placeholder="0"
                {...register("safetyStock", { valueAsNumber: true })}
              />
              <FieldError errors={[errors.safetyStock]} />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "저장 중…" : mode === "edit" ? "수정" : "등록"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
