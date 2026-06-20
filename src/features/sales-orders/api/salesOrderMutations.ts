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
      await api.put(`/sales-orders/${soNumber}`, toBody(input));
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
      await api.patch(`/sales-orders/${soNumber}/submit`);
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
      await api.delete(`/sales-orders/${soNumber}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" }),
  });
}
