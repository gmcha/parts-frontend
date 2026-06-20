import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/axios";

export interface ConsumeItem {
  sku: string;
  quantity: number;
}

export interface ConsumeStockArgs {
  warehouseCode: string; // 사용(출고) 창고 — 내 지점 창고
  items: ConsumeItem[]; // 1~50개, sku 중복 불가(호출 측에서 합산)
}

// 재고 사용 (지점 출고) — POST /stocks/consume, 204 No Content.
// 위험 명령이라 Idempotency-Key(UUIDv7 권장) 필수 — 호출마다 새 키 생성.
// 전 항목 성공 또는 전체 롤백(all-or-nothing).
export function useConsumeStock() {
  return useMutation({
    mutationFn: async ({ warehouseCode, items }: ConsumeStockArgs): Promise<void> => {
      await api.post(
        "/stocks/consume",
        { warehouseCode, items },
        { headers: { "Idempotency-Key": crypto.randomUUID() } },
      );
    },
  });
}
