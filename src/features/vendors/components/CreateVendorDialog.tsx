import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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

interface Props {
  // 챗봇 prefill로 폼을 채우고 싶을 때 부모가 열림 상태를 제어한다(미지정 시 내부 토글).
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  // 열릴 때 폼에 채워 넣을 초기값(부분 지정 가능). 닫히면 기본값으로 복귀.
  initialValues?: Partial<CreateVendorInput>;
}

export function CreateVendorDialog({ open: openProp, onOpenChange, initialValues }: Props = {}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const setOpen = (next: boolean) => {
    onOpenChange?.(next);
    if (openProp === undefined) setInternalOpen(next);
  };
  const { mutateAsync, isPending, error, reset: resetMutation } = useCreateVendor();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateVendorInput>({
    resolver: zodResolver(createVendorSchema),
    defaultValues: DEFAULT_VALUES,
  });

  // 열리면 prefill 반영(부분값은 기본값 위에 덮어씀), 닫히면 폼·뮤테이션 상태 초기화
  // (재오픈 시 이전 실패 에러 노출 방지)
  useEffect(() => {
    if (open) {
      reset({ ...DEFAULT_VALUES, ...initialValues });
    } else {
      reset(DEFAULT_VALUES);
      resetMutation();
    }
  }, [open, initialValues, reset, resetMutation]);

  const onSubmit = async (values: CreateVendorInput) => {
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
            <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            </FieldGroup>
          </section>

          <section className="flex flex-col gap-4">
            <p className="text-xs font-medium text-muted-foreground">연락처</p>
            <FieldGroup>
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
            </FieldGroup>
          </section>

          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            등록 후 공급 품목은 상세 화면에서 추가하실 수 있습니다.
          </p>

          {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}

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
