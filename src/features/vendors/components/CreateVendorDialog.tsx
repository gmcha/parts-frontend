import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Plus } from "lucide-react";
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

import { useCreateVendor } from "../api/vendorMutations";
import type { CreateVendorInput } from "../schemas/vendor";
import { createVendorSchema } from "../schemas/vendor";

// 모듈 로드 시점이 아닌 호출 시점의 오늘 날짜로 기본값 생성 (장시간 열려있는 탭에서 stale 방지)
const getDefaultValues = (): CreateVendorInput => ({
  name: "",
  ceo: "",
  phone: "",
  address: "",
  startedAt: format(new Date(), "yyyy-MM-dd"),
});

export function CreateVendorDialog() {
  const [open, setOpen] = useState(false);
  const { mutateAsync, isPending } = useCreateVendor();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateVendorInput>({
    resolver: zodResolver(createVendorSchema),
    defaultValues: getDefaultValues(),
  });

  // 모달이 닫히면 폼 초기화
  useEffect(() => {
    if (!open) reset(getDefaultValues());
  }, [open, reset]);

  const onSubmit = async (values: CreateVendorInput) => {
    await mutateAsync(values);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-1.5">
            <Plus className="size-4" />
            공급사 등록
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>공급사 등록</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <section className="flex flex-col gap-4">
            <p className="text-xs font-medium text-muted-foreground">기본 정보</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>
                  공급사코드
                  <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
                    자동 생성
                  </span>
                </Label>
                <Input value="VD-" disabled className="bg-muted/50 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">생성 시 자동 생성됩니다.</p>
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

          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            등록 후 공급 품목은 상세 화면에서 추가하실 수 있습니다.
          </p>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              취소
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "등록 중…" : "등록"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
