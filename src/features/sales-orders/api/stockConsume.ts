import { useMutation, useQueryClient } from "@tanstack/react-query";
import { v7 as uuidv7 } from "uuid";

import { api } from "@/lib/axios";
import { toastSuccess } from "@/lib/toast";

export interface ConsumeItem {
  sku: string;
  quantity: number;
}

export interface ConsumeStockArgs {
  warehouseCode: string; // 사용(출고) 창고 — 내 지점 창고
  items: ConsumeItem[]; // 1~50개, sku 중복 불가(호출 측에서 합산)
}

// 재고 사용 (지점 출고) — POST /stocks/consume, 204 No Content.
// 위험 명령이라 Idempotency-Key 필수. Inventory 규약상 UUIDv7 MUST이므로
// 브라우저 내장 crypto.randomUUID()(v4)가 아닌 uuid 라이브러리의 v7을 쓴다.
// 전 항목 성공 또는 전체 롤백(all-or-nothing).
export function useConsumeStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ warehouseCode, items }: ConsumeStockArgs): Promise<void> => {
      await api.post(
        "/stocks/consume",
        { warehouseCode, items },
        { headers: { "Idempotency-Key": uuidv7() } },
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stocks"], refetchType: "all" });
      toastSuccess("출고 처리했습니다.");
    },
  });
}
