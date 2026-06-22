import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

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
import { getApiErrorMessage } from "@/lib/apiError";

import { useUpdateWarehouse } from "../api/warehouseMutations";
import type { UpdateWarehouseInput, Warehouse } from "../schemas/warehouse";
import { updateWarehouseSchema } from "../schemas/warehouse";

interface Props {
  warehouse: Warehouse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// 코드·유형은 변경 불가(백엔드 PATCH는 name/address만 수용) → 비활성 표시
export function EditWarehouseDialog({ warehouse, open, onOpenChange }: Props) {
  const { mutateAsync, isPending, error, reset: resetMutation } = useUpdateWarehouse();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateWarehouseInput>({
    resolver: zodResolver(updateWarehouseSchema),
    defaultValues: { name: warehouse.name, address: warehouse.address },
  });

  // 모달 열릴 때 대상 창고 값으로 채우고, 닫히면 뮤테이션 상태 초기화
  useEffect(() => {
    if (open) {
      reset({ name: warehouse.name, address: warehouse.address });
    } else {
      resetMutation();
    }
  }, [open, warehouse, reset, resetMutation]);

  const onSubmit = async (values: UpdateWarehouseInput) => {
    try {
      await mutateAsync({ code: warehouse.code, input: values });
      onOpenChange(false);
    } catch {
      // 실패 메시지는 아래 배너에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>창고 수정</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="wh-edit-code">창고 코드</FieldLabel>
              <Input
                id="wh-edit-code"
                value={warehouse.code}
                disabled
                className="bg-muted/50 text-muted-foreground"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="wh-edit-type">유형</FieldLabel>
              <Input
                id="wh-edit-type"
                value={warehouse.type}
                disabled
                className="bg-muted/50 text-muted-foreground"
              />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="wh-edit-name">창고명 *</FieldLabel>
              <Input id="wh-edit-name" {...register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="wh-edit-address">주소 *</FieldLabel>
              <Input id="wh-edit-address" {...register("address")} />
              <FieldError errors={[errors.address]} />
            </Field>
          </FieldGroup>

          {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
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
