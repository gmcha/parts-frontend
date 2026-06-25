import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { getApiErrorMessage } from "@/lib/apiError";

import { useCreateForm } from "../api/salesOrders";
import { useConsumeStock } from "../api/stockConsume";
import { MAX_LINES, ShipmentFormLines } from "../components/ShipmentFormLines";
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
      unitPrice: 0,
      currentStock: null,
      safetyStock: null,
      stockLevel: null,
    },
  ],
};

// 같은 sku는 백엔드가 거부하므로 수량을 합산해 하나로 보낸다(클라이언트 책임).
function mergeBySku(lines: SalesOrderInput["lines"]) {
  const map = new Map<string, number>();
  for (const l of lines) {
    const sku = l.sku.trim();
    if (!sku) continue;
    map.set(sku, (map.get(sku) ?? 0) + (Number(l.qty) || 0));
  }
  return [...map].map(([sku, quantity]) => ({ sku, quantity }));
}

// 지점 출고 — 지점 재고를 사용(차감)한다. 좌측 메뉴 "지점 출고"로 진입.
// warehouseOverride: 관리자 판매 관리 지점 탭에서 선택 지점 창고로 조작할 때 주입.
export function BranchShipmentPage({
  warehouseOverride,
  embedded = false,
}: {
  warehouseOverride?: { code: string; name: string };
  embedded?: boolean;
} = {}) {
  const { isBranch, isLoading: sessionLoading } = useSalesUser();
  const admin = Boolean(warehouseOverride);
  const { data: ownWarehouse, isLoading: formLoading } = useCreateForm(isBranch && !admin);
  const warehouse = warehouseOverride ?? ownWarehouse;
  const consume = useConsumeStock();

  const form = useForm<SalesOrderInput>({
    resolver: zodResolver(salesOrderInputSchema),
    defaultValues: DEFAULT_VALUES,
  });
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = form;

  const lines = useWatch({ control, name: "lines" });
  const filled = (lines ?? []).filter((l) => l.sku.trim());
  const totalQty = filled.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);

  // zod 검증 통과 후 — 모든 라인이 유효하므로 같은 sku만 합산해 전송한다.
  const submit = handleSubmit(async (values) => {
    if (!warehouse) return;
    try {
      await consume.mutateAsync({ warehouseCode: warehouse.code, items: mergeBySku(values.lines) });
      reset(DEFAULT_VALUES); // 성공 시 폼 초기화
    } catch {
      // 실패 메시지는 아래 에러 배너에서 표시
    }
  });

  if (!admin && !sessionLoading && !isBranch) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        지점 출고는 지점 직원(BRANCH) 전용입니다.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          {!embedded && <p className="text-sm text-muted-foreground">업무 › 판매 관리</p>}
          <div className={`flex items-center gap-3 ${embedded ? "" : "mt-1"}`}>
            {!embedded && <h1 className="text-2xl font-bold">판매 관리</h1>}
            {warehouse && (
              <span className="rounded-md bg-foreground px-2 py-0.5 text-sm font-medium text-background">
                {warehouse.name} · {warehouse.code}
              </span>
            )}
          </div>
        </div>
        <Button
          type="submit"
          className="gap-1.5"
          disabled={consume.isPending || formLoading || !warehouse}
        >
          <Check className="size-4" />
          {consume.isPending ? "출고 처리 중…" : "출고 등록"}
        </Button>
      </div>

      {consume.isSuccess && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          출고가 등록되어 재고가 차감되었습니다.
        </div>
      )}
      {consume.error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(consume.error)}
        </div>
      )}

      {/* 출고 품목 */}
      <FormProvider {...form}>
        <ShipmentFormLines warehouseCode={warehouse?.code ?? ""} />
      </FormProvider>
      <FieldError errors={[errors.lines]} />

      {/* 합계 */}
      <div className="flex items-center justify-between rounded-lg border border-border/40 px-5 py-4">
        <p className="text-sm text-muted-foreground">
          총 라인 {filled.length}건 · 총 수량 {totalQty.toLocaleString("ko-KR")}
        </p>
        {filled.length > MAX_LINES && (
          <span className="text-sm text-destructive">
            라인은 최대 {MAX_LINES}개까지 가능합니다.
          </span>
        )}
      </div>
    </form>
  );
}
