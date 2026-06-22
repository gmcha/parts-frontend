import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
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

import { useCreateWarehouse } from "../api/warehouseMutations";
import type { CreateWarehouseInput, WarehouseType } from "../schemas/warehouse";
import { createWarehouseSchema, WAREHOUSE_TYPE_LABEL } from "../schemas/warehouse";

const DEFAULT_VALUES: CreateWarehouseInput = {
  code: "",
  name: "",
  type: "DEALER",
  address: "",
};

export function CreateWarehouseDialog() {
  const [open, setOpen] = useState(false);
  const { mutateAsync, isPending, error, reset: resetMutation } = useCreateWarehouse();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<CreateWarehouseInput>({
    resolver: zodResolver(createWarehouseSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (!open) {
      reset(DEFAULT_VALUES);
      resetMutation();
    }
  }, [open, reset, resetMutation]);

  const onSubmit = async (values: CreateWarehouseInput) => {
    try {
      await mutateAsync(values);
      setOpen(false);
    } catch {
      // 실패 메시지는 아래 배너에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-1.5">
            <Plus className="size-4" />
            창고 추가
          </Button>
        }
      />
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>창고 추가</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    <SelectTrigger id="wh-type">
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
          </FieldGroup>

          {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              취소
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "추가 중…" : "추가"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
