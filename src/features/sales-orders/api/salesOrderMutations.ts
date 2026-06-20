import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { SalesOrderInput } from "../schemas/salesOrder";

// 입력 폼 → 백엔드 요청 바디 { note?, lines: [{ sku, quantity }] }
function toBody(input: SalesOrderInput) {
  return {
    note: input.note?.trim() || undefined,
    lines: input.lines
      .filter((l) => l.sku.trim())
      .map((l) => ({ sku: l.sku.trim(), quantity: Number(l.qty) })),
  };
}

interface CreateApiResponse {
  soNumber: string;
}

export interface CreateSalesOrderArgs {
  input: SalesOrderInput;
}

// 임시저장(등록) — DRAFT 생성 (POST /sales-orders)
export function useCreateSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ input }: CreateSalesOrderArgs): Promise<{ soNumber: string }> => {
      const { data } = await api.post<CreateApiResponse>("/sales-orders", toBody(input));
      return { soNumber: data.soNumber };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" }),
  });
}

export interface UpdateSalesOrderArgs {
  soNumber: string;
  input: SalesOrderInput;
}

// 임시저장(수정) — DRAFT 라인 통째 교체 (PUT /sales-orders/{soNumber})
export function useUpdateSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      soNumber,
      input,
    }: UpdateSalesOrderArgs): Promise<{ soNumber: string }> => {
      await api.put(`/sales-orders/${encodeURIComponent(soNumber)}`, toBody(input));
      return { soNumber };
    },
    onSuccess: ({ soNumber }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", "detail", soNumber] });
    },
  });
}

// 요청 제출 — DRAFT → REQUESTED (PATCH /sales-orders/{soNumber}/submit, 지점 매니저)
export function useSubmitSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (soNumber: string): Promise<{ soNumber: string }> => {
      await api.patch(`/sales-orders/${encodeURIComponent(soNumber)}/submit`);
      return { soNumber };
    },
    onSuccess: ({ soNumber }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", "detail", soNumber] });
    },
  });
}

// 임시저장 삭제 — DRAFT 전용 (DELETE /sales-orders/{soNumber})
export function useDeleteSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (soNumber: string): Promise<void> => {
      await api.delete(`/sales-orders/${encodeURIComponent(soNumber)}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" }),
  });
}

export interface ApproveSalesOrderArgs {
  soNumber: string;
  toWarehouseCode: string; // 수신(출고) 창고
}

// 승인 — REQUESTED → SHIPPED (본사). 위험 명령이라 Idempotency-Key(UUIDv4) 필수.
export function useApproveSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ soNumber, toWarehouseCode }: ApproveSalesOrderArgs) => {
      await api.patch(
        `/sales-orders/${encodeURIComponent(soNumber)}/approve`,
        { toWarehouseCode },
        { headers: { "Idempotency-Key": crypto.randomUUID() } },
      );
      return { soNumber };
    },
    onSuccess: ({ soNumber }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", "detail", soNumber] });
    },
  });
}

export interface RejectSalesOrderArgs {
  soNumber: string;
  rejectCause: string;
  rejectNote?: string;
}

// 거절 — REQUESTED → REJECTED (본사)
export function useRejectSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ soNumber, rejectCause, rejectNote }: RejectSalesOrderArgs) => {
      await api.patch(`/sales-orders/${encodeURIComponent(soNumber)}/reject`, {
        rejectCause,
        rejectNote,
      });
      return { soNumber };
    },
    onSuccess: ({ soNumber }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", "detail", soNumber] });
    },
  });
}

// 입고 확인 — SHIPPED → DELIVERED (지점). 위험 명령이라 Idempotency-Key(UUIDv4) 필수.
// 내부적으로 지점창고 입고(인벤토리)가 일어나므로 전량 입고만 지원(body 없음).
export function useDeliverSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (soNumber: string): Promise<{ soNumber: string }> => {
      await api.patch(`/sales-orders/${encodeURIComponent(soNumber)}/deliver`, undefined, {
        headers: { "Idempotency-Key": crypto.randomUUID() },
      });
      return { soNumber };
    },
    onSuccess: ({ soNumber }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", "detail", soNumber] });
    },
  });
}

// 요청 취소 — DRAFT·REQUESTED → CANCELED (지점 매니저)
export function useCancelSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (soNumber: string): Promise<{ soNumber: string }> => {
      await api.patch(`/sales-orders/${encodeURIComponent(soNumber)}/cancel`);
      return { soNumber };
    },
    onSuccess: ({ soNumber }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", "detail", soNumber] });
    },
  });
}
