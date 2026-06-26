import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useLocation } from "react-router";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { CHAT_PREFILL_STATE_KEY } from "@/features/chat/schemas/action";
import { getApiErrorMessage } from "@/lib/apiError";

import { fetchFormItem, useCreateForm } from "../api/salesOrders";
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
    setValue,
    getValues,
    formState: { errors },
  } = form;

  const { replace } = useFieldArray({ control, name: "lines" });

  const lines = useWatch({ control, name: "lines" });
  const filled = (lines ?? []).filter((l) => l.sku.trim());
  const totalQty = filled.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const warehouseCode = warehouse?.code;

  // 라인 추가 후 폼 BFF로 내 지점 재고(현재고·안전재고·레벨)를 보강한다.
  // sku 일치만 확인하고 덮어쓰며, 그 사이 라인이 바뀌었으면 건너뛴다.
  const enrich = useCallback(
    async (sku: string) => {
      if (!warehouseCode) return;
      try {
        const r = await fetchFormItem(sku, warehouseCode);
        const idx = getValues("lines").findIndex((l) => l.sku === sku);
        if (idx < 0) return; // 그 사이 삭제됨
        setValue(`lines.${idx}.name`, r.name);
        setValue(`lines.${idx}.unit`, r.unit);
        setValue(`lines.${idx}.currentStock`, r.currentStock);
        setValue(`lines.${idx}.safetyStock`, r.safetyStock);
        setValue(`lines.${idx}.stockLevel`, r.stockLevel);
      } catch {
        // 조회 실패 시 기본 정보만 유지
      }
    },
    [warehouseCode, getValues, setValue],
  );

  // 챗봇 액션의 prefill(nav state)을 받아 요청 품목을 채운다. 보강(enrich)에 창고가 필요하므로 창고 로드 후 1회 적용.
  const location = useLocation();
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (prefillApplied.current || !warehouseCode) return;
    const state = location.state as Record<string, unknown> | null;
    const prefill = state?.[CHAT_PREFILL_STATE_KEY] as
      | { items?: { sku: string; qty: number }[] }
      | undefined;
    if (!prefill) return;
    prefillApplied.current = true;
    // 중복 SKU는 수량을 합쳐 단일 라인으로(제출 시 mergeBySku와 동일 원칙) — enrich가 sku로 첫 인덱스만 찾으므로
    // 중복이 있으면 뒤 라인 보강이 누락된다. 미리 합쳐 SKU를 유일하게 만든다.
    const bySku = new Map<string, number>();
    for (const it of prefill.items ?? []) bySku.set(it.sku, (bySku.get(it.sku) ?? 0) + it.qty);
    const items = Array.from(bySku, ([sku, qty]) => ({ sku, qty })).slice(0, MAX_LINES);
    if (items.length === 0) return;
    replace(
      items.map((it) => ({
        sku: it.sku,
        name: "",
        unit: "",
        qty: it.qty,
        unitPrice: 0,
        currentStock: null,
        safetyStock: null,
        stockLevel: null,
      })),
    );
    // sku만 채운 라인을 폼 BFF로 품명·재고 보강(SKU가 유일하므로 enrich 인덱스 모호 없음).
    items.forEach((it) => void enrich(it.sku));
  }, [warehouseCode, location.state, replace, enrich]);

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
          {!embedded && (
            <p className="text-sm text-muted-foreground">업무 › 판매 관리 › 지점 출고</p>
          )}
          <div className={`flex items-center gap-3 ${embedded ? "" : "mt-1"}`}>
            {!embedded && <h1 className="text-2xl font-bold">지점 출고</h1>}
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
      <div className="flex items-center justify-between rounded-lg border border-border px-5 py-4">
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
