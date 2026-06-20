import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { SalesOrderInput } from "../schemas/salesOrder";
import { mockCreateDraft, mockDelete, mockSubmit, mockUpdateDraft } from "./salesOrders";

// 모든 변이는 현재 목업 저장소를 조작한다. 실제 연동 시엔 각 mutationFn 본문을
// salesOrders.ts 상단 주석의 api 호출로 교체하면 된다.

export interface CreateSalesOrderArgs {
  input: SalesOrderInput;
}

// 임시저장(등록) — 항상 DRAFT 생성. 제출은 수정 화면의 "요청 제출"에서 수행.
export function useCreateSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ input }: CreateSalesOrderArgs): Promise<{ reqNo: string }> => {
      // await api.post("/sales-orders", payload)
      await new Promise((r) => setTimeout(r, 300));
      return mockCreateDraft(input);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" }),
  });
}

export interface UpdateSalesOrderArgs {
  reqNo: string;
  input: SalesOrderInput;
}

// 임시저장(수정) — DRAFT 내용 갱신
export function useUpdateSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ reqNo, input }: UpdateSalesOrderArgs): Promise<{ reqNo: string }> => {
      // await api.put(`/sales-orders/${reqNo}`, payload)
      await new Promise((r) => setTimeout(r, 300));
      mockUpdateDraft(reqNo, input);
      return { reqNo };
    },
    onSuccess: ({ reqNo }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", reqNo] });
    },
  });
}

// 요청 제출 — DRAFT → REQUESTED (BRANCH_MANAGER 전용 동작)
export function useSubmitSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reqNo: string): Promise<{ reqNo: string }> => {
      // await api.patch(`/sales-orders/${reqNo}/submit`)
      await new Promise((r) => setTimeout(r, 300));
      mockSubmit(reqNo);
      return { reqNo };
    },
    onSuccess: ({ reqNo }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", reqNo] });
    },
  });
}

// 삭제 — DRAFT 전용 물리 삭제
export function useDeleteSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reqNo: string): Promise<void> => {
      // await api.delete(`/sales-orders/${reqNo}`)
      await new Promise((r) => setTimeout(r, 300));
      mockDelete(reqNo);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" }),
  });
}
