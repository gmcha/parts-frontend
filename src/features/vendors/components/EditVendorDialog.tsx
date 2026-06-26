import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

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
import { getApiErrorMessage } from "@/lib/apiError";

import { useUpdateVendor } from "../api/vendorMutations";
import type { CreateVendorInput, Vendor } from "../schemas/vendor";
import { createVendorSchema } from "../schemas/vendor";

// open/onOpenChange를 주면 제어형(트리거 숨김, 목록 케밥에서 사용), 안 주면 자체 트리거 버튼(상세 페이지).
export function EditVendorDialog({
  vendor,
  open: openProp,
  onOpenChange,
}: {
  vendor: Vendor;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const controlled = openProp !== undefined;
  const [openState, setOpenState] = useState(false);
  const open = controlled ? openProp : openState;
  const setOpen = (next: boolean) => (controlled ? onOpenChange?.(next) : setOpenState(next));
  const { mutateAsync, isPending, error, reset: resetMutation } = useUpdateVendor();

  const defaultValues: CreateVendorInput = {
    name: vendor.name,
    ceo: vendor.ceo,
    phone: vendor.phone,
    address: vendor.address,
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

  // 열 때 현재 공급사 값으로 채우고, 닫을 때 뮤테이션 상태 초기화 (재오픈 시 이전 실패 에러 노출 방지)
  useEffect(() => {
    if (open) reset(defaultValues);
    else resetMutation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = async (values: CreateVendorInput) => {
    try {
      await mutateAsync({ code: vendor.code, input: values });
      setOpen(false);
    } catch {
      // 실패 메시지는 아래 배너에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!controlled && (
        <DialogTrigger
          render={
            <Button variant="outline" className="gap-1.5">
              <Pencil className="size-4" />
              수정
            </Button>
          }
        />
      )}
      <DialogContent className="sm:max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>공급사 수정</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <section className="flex flex-col gap-4">
            <p className="text-xs font-medium text-muted-foreground">기본 정보</p>
            <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="edit-vendor-code">
                  공급사코드
                  <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
                    수정 불가
                  </span>
                </FieldLabel>
                <Input
                  id="edit-vendor-code"
                  value={vendor.code}
                  disabled
                  className="bg-muted/50 text-muted-foreground"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-vendor-name">공급사명 *</FieldLabel>
                <Input id="edit-vendor-name" placeholder="(주)OO산업" {...register("name")} />
                <FieldError errors={[errors.name]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-vendor-ceo">대표자 *</FieldLabel>
                <Input id="edit-vendor-ceo" placeholder="대표자명" {...register("ceo")} />
                <FieldError errors={[errors.ceo]} />
              </Field>
            </FieldGroup>
          </section>

          <section className="flex flex-col gap-4">
            <p className="text-xs font-medium text-muted-foreground">연락처</p>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="edit-vendor-phone">대표 전화 *</FieldLabel>
                <Input id="edit-vendor-phone" placeholder="02-0000-0000" {...register("phone")} />
                <FieldError errors={[errors.phone]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-vendor-address">주소 *</FieldLabel>
                <Input id="edit-vendor-address" placeholder="주소 입력" {...register("address")} />
                <FieldError errors={[errors.address]} />
              </Field>
            </FieldGroup>
          </section>

          {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}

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
