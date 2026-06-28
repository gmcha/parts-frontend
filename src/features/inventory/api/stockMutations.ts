import { useMutation, useQueryClient } from "@tanstack/react-query";
import { v7 as uuidv7 } from "uuid";

import { api } from "@/lib/axios";
import { toastSuccess } from "@/lib/toast";

import type { AdjustStockInput, UpdateSafetyStockInput } from "../schemas/stock";

// POST /api/stocks/adjust (StockAdjustRequest {stockId,actualQuantity,reason})
// 위험 명령이라 Idempotency-Key 필수. Inventory 규약상 UUIDv7 MUST (v4 아님).
async function adjustStock(input: AdjustStockInput): Promise<void> {
  await api.post("/stocks/adjust", input, { headers: { "Idempotency-Key": uuidv7() } });
}

// PATCH /api/stocks/{id}/safety-stock (StockSafetyStockUpdateRequest {safetyStock})
interface UpdateSafetyStockArgs {
  id: number;
  input: UpdateSafetyStockInput;
}

async function updateSafetyStock({ id, input }: UpdateSafetyStockArgs): Promise<void> {
  await api.patch(`/stocks/${id}/safety-stock`, input);
}

export function useAdjustStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adjustStock,
    // 조정은 즉시 반영 → 목록·카드·상세패널·이력 전부 갱신
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stocks"], refetchType: "all" });
      toastSuccess("재고를 조정했습니다.");
    },
  });
}

export function useUpdateSafetyStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateSafetyStock,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stocks"], refetchType: "all" });
      toastSuccess("안전재고를 수정했습니다.");
    },
  });
}
