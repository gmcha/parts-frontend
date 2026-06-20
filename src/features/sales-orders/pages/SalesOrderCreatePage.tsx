import { zodResolver } from "@hookform/resolvers/zod";
import { Save, X } from "lucide-react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";

import { useMyBranch } from "../api/salesOrderFormData";
import { useCreateSalesOrder } from "../api/salesOrderMutations";
import { SalesOrderFormLines } from "../components/SalesOrderFormLines";
import type { SalesOrderInput } from "../schemas/salesOrder";
import { salesOrderInputSchema } from "../schemas/salesOrder";

const DEFAULT_VALUES: SalesOrderInput = {
  memo: "",
  lines: [
    {
      partId: "",
      partCode: "",
      partName: "",
      unit: "",
      qty: 1,
      currentStock: 0,
      safetyStock: 0,
      stockLevel: "NORMAL",
    },
  ],
};

export function SalesOrderCreatePage() {
  const navigate = useNavigate();
  const branch = useMyBranch();
  const { mutateAsync, isPending, error } = useCreateSalesOrder();

  const form = useForm<SalesOrderInput>({
    resolver: zodResolver(salesOrderInputSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const lines = useWatch({ control, name: "lines" });
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);

  // 등록은 항상 DRAFT(임시저장). 제출은 수정 화면의 "요청 제출"에서 수행.
  const submit = handleSubmit(async (values: SalesOrderInput) => {
    try {
      const { reqNo } = await mutateAsync({ input: values });
      navigate(`/sales-orders/${reqNo}/edit`);
    } catch {
      // 실패 메시지는 아래 에러 배너에서 표시
    }
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">발주 › 내 지점 발주 요청 › 신규 등록</p>
          <h1 className="mt-1 text-2xl font-bold">발주 요청 등록</h1>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="destructive"
            className="gap-1.5"
            onClick={() => navigate("/sales-orders")}
          >
            <X className="size-4" />
            취소
          </Button>
          <Button type="submit" className="gap-1.5" disabled={isPending}>
            <Save className="size-4" />
            {isPending ? "저장 중…" : "임시저장"}
          </Button>
        </div>
      </div>

      {/* 등록 실패 안내 */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(error)}
        </div>
      )}

      {/* 요청 정보 */}
      <div className="rounded-xl border bg-card p-5">
        <div className="grid grid-cols-1 gap-5">
          <Field>
            <FieldLabel>요청 지점</FieldLabel>
            <p className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">◇</span>
              <span className="font-medium">{branch?.name ?? "—"}</span>
              {branch && (
                <span className="text-muted-foreground">
                  {branch.code}
                  {branch.region && ` · ${branch.region}`}
                </span>
              )}
            </p>
          </Field>

          <Field>
            <FieldLabel htmlFor="so-memo">메모</FieldLabel>
            <Textarea
              id="so-memo"
              rows={3}
              placeholder="요청 사유, 우선 출고 사항 등을 본사에 전달"
              {...register("memo")}
            />
          </Field>
        </div>
      </div>

      {/* 요청 품목 */}
      <FormProvider {...form}>
        <SalesOrderFormLines />
      </FormProvider>
      <FieldError errors={[errors.lines]} />

      {/* 합계 */}
      <div className="flex items-center justify-between rounded-xl border bg-card px-5 py-4">
        <p className="text-sm text-muted-foreground">
          총 라인 {lines.length}건 · 총 수량 {totalQty.toLocaleString("ko-KR")}
        </p>
      </div>
    </form>
  );
}
