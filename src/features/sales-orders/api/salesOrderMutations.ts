import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { toastSuccess } from "@/lib/toast";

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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      toastSuccess("요청을 등록했습니다.");
    },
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
    onSuccess: (_data, soNumber) => {
      // 삭제된 SO의 상세·가용성 캐시 제거.
      qc.removeQueries({ queryKey: ["sales-orders", "detail", soNumber] });
      qc.removeQueries({ queryKey: ["sales-orders", "availability", soNumber] });
      // 목록·KPI 등만 갱신. 삭제된 soNumber의 상세/가용성은 재조회 금지(404→토스트 방지).
      qc.invalidateQueries({
        predicate: (q) => {
          const k = q.queryKey;
          if (k[0] !== "sales-orders") return false;
          if ((k[1] === "detail" || k[1] === "availability") && k[2] === soNumber) return false;
          return true;
        },
        refetchType: "all",
      });
    },
  });
}

export interface ApproveSalesOrderArgs {
  soNumber: string;
  toWarehouseCode: string; // 수신(출고) 창고
}

// 승인 — REQUESTED → SHIPPED (본사). 멱등은 Sales가 soNumber로 내부 처리하므로
// 클라이언트가 Idempotency-Key를 보내지 않는다(헤더를 안 읽음).
export function useApproveSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ soNumber, toWarehouseCode }: ApproveSalesOrderArgs) => {
      await api.patch(`/sales-orders/${encodeURIComponent(soNumber)}/approve`, { toWarehouseCode });
      return { soNumber };
    },
    onSuccess: ({ soNumber }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", "detail", soNumber] });
      toastSuccess("요청을 승인했습니다.");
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
      toastSuccess("요청을 반려했습니다.");
    },
  });
}

// 입고 확인 — SHIPPED → DELIVERED (지점). 전량 입고만 지원(body 없음).
// 멱등은 Sales가 soNumber로 내부 처리하므로 클라이언트가 Idempotency-Key를 보내지 않는다.
export function useDeliverSalesOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (soNumber: string): Promise<{ soNumber: string }> => {
      await api.patch(`/sales-orders/${encodeURIComponent(soNumber)}/deliver`);
      return { soNumber };
    },
    onSuccess: ({ soNumber }) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["sales-orders", "detail", soNumber] });
      toastSuccess("입고 확인했습니다.");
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
      toastSuccess("요청을 취소했습니다.");
    },
  });
}
