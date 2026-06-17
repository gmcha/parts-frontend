import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useUpdateVendor } from "../api/vendorMutations";
import type { CreateVendorInput, Vendor } from "../schemas/vendor";
import { createVendorSchema } from "../schemas/vendor";

export function EditVendorDialog({ vendor }: { vendor: Vendor }) {
  const [open, setOpen] = useState(false);
  const { mutateAsync, isPending } = useUpdateVendor();

  const defaultValues: CreateVendorInput = {
    name: vendor.name,
    ceo: vendor.ceo,
    phone: vendor.phone,
    address: vendor.address,
    startedAt: vendor.startedAt,
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateVendorInput>({
    resolver: zodResolver(createVendorSchema),
    defaultValues,
  });

  // 모달을 열 때마다 현재 공급사 값으로 채움
  useEffect(() => {
    if (open) reset(defaultValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = async (values: CreateVendorInput) => {
    await mutateAsync({ code: vendor.code, input: values });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" className="gap-1.5">
            <Pencil className="size-4" />
            수정
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>공급사 수정</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <section className="flex flex-col gap-4">
            <p className="text-xs font-medium text-muted-foreground">기본 정보</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>
                  공급사코드
                  <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
                    수정 불가
                  </span>
                </Label>
                <Input value={vendor.code} disabled className="bg-muted/50 text-muted-foreground" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>공급사명 *</Label>
                <Input placeholder="(주)OO산업" {...register("name")} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>대표자 *</Label>
                <Input placeholder="대표자명" {...register("ceo")} />
                {errors.ceo && <p className="text-xs text-destructive">{errors.ceo.message}</p>}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <p className="text-xs font-medium text-muted-foreground">연락처</p>
            <div className="flex flex-col gap-1.5">
              <Label>대표 전화 *</Label>
              <Input placeholder="02-0000-0000" {...register("phone")} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>주소 *</Label>
              <Input placeholder="주소 검색" {...register("address")} />
              {errors.address && (
                <p className="text-xs text-destructive">{errors.address.message}</p>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-muted-foreground">거래 시작일</p>
            <Input type="date" {...register("startedAt")} />
            {errors.startedAt && (
              <p className="text-xs text-destructive">{errors.startedAt.message}</p>
            )}
          </section>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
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
