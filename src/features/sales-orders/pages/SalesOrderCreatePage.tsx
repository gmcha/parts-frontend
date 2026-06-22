import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, Save, X } from "lucide-react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";

import { useCreateSalesOrder } from "../api/salesOrderMutations";
import { useCreateForm } from "../api/salesOrders";
import { SalesOrderFormLines } from "../components/SalesOrderFormLines";
import { useSalesUser } from "../hooks/useSalesUser";
import type { SalesOrderInput } from "../schemas/salesOrder";
import { salesOrderInputSchema } from "../schemas/salesOrder";

const DEFAULT_VALUES: SalesOrderInput = {
  note: "",
  lines: [
    {
      sku: "",
      name: "",
      unit: "",
      qty: 1,
      currentStock: null,
      safetyStock: null,
      stockLevel: null,
    },
  ],
};

export function SalesOrderCreatePage() {
  const navigate = useNavigate();
  const { isBranch, isLoading: sessionLoading } = useSalesUser();
  const { data: warehouse, isLoading: formLoading } = useCreateForm(isBranch);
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
  const note = useWatch({ control, name: "note" });
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  // 부품 선택도 메모 입력도 없으면 "기입한 정보 없음" → 임시저장 비활성(hover 색 변화 없음)
  const hasInput = lines.some((l) => l.sku.trim()) || Boolean(note?.trim());

  // 등록은 항상 DRAFT(임시저장). 제출은 수정 화면의 "요청 제출"에서 수행.
  const submit = handleSubmit(async (values: SalesOrderInput) => {
    try {
      const { soNumber } = await mutateAsync({ input: values });
      navigate(`/sales-orders/${soNumber}/edit`);
    } catch {
      // 실패 메시지는 아래 에러 배너에서 표시
    }
  });

  if (!sessionLoading && !isBranch) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        지점 발주 요청 등록은 지점 직원(BRANCH) 전용입니다.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">발주 › 내 지점 발주 요청 › 신규 등록</p>
          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              aria-label="뒤로가기"
              onClick={() => navigate(-1)}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </button>
            <h1 className="text-2xl font-bold">발주 요청 등록</h1>
          </div>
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
          <Button type="submit" className="gap-1.5" disabled={isPending || !warehouse || !hasInput}>
            <Save className="size-4" />
            {isPending ? "저장 중…" : "임시저장"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(error)}
        </div>
      )}

      {/* 요청 정보 */}
      <div className="rounded-lg border border-border/40 p-5">
        <div className="grid grid-cols-1 gap-5">
          <Field>
            <FieldLabel>요청 지점</FieldLabel>
            <p className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">◇</span>
              {formLoading ? (
                <span className="text-muted-foreground">불러오는 중…</span>
              ) : warehouse ? (
                <>
                  <span className="font-medium">{warehouse.name}</span>
                  <span className="text-muted-foreground">{warehouse.code}</span>
                </>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </p>
          </Field>

          <Field>
            <FieldLabel htmlFor="so-note">메모</FieldLabel>
            <Textarea
              id="so-note"
              rows={3}
              placeholder="요청 사유, 우선 출고 사항 등을 본사에 전달"
              {...register("note")}
            />
          </Field>
        </div>
      </div>

      {/* 요청 품목 */}
      <FormProvider {...form}>
        <SalesOrderFormLines warehouseCode={warehouse?.code ?? ""} />
      </FormProvider>
      <FieldError errors={[errors.lines]} />

      {/* 합계 */}
      <div className="flex items-center justify-between rounded-lg border border-border/40 px-5 py-4">
        <p className="text-sm text-muted-foreground">
          총 라인 {lines.length}건 · 총 수량 {totalQty.toLocaleString("ko-KR")}
        </p>
      </div>
    </form>
  );
}
