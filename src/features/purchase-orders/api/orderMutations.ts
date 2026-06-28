import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { toastSuccess } from "@/lib/toast";

import type { CreateOrderInput } from "../schemas/order";

// 발주 등록 요청 (PurchaseOrderCreateRequest)
interface PoCreateApiRequest {
  vendorCode: string;
  targetWarehouseCode: string;
  note?: string;
  confirm: boolean; // false → DRAFT, true → CONFIRMED
  lines: { sku: string; quantity: number }[];
}
// 발주 등록 응답 (PurchaseOrderResponse) — 별도 id 없이 poNumber가 식별자
interface PoCreateApiResponse {
  poNumber: string;
}

export interface CreateOrderArgs {
  input: CreateOrderInput;
  confirm: boolean;
}

async function createOrder({ input, confirm }: CreateOrderArgs): Promise<{ poNo: string }> {
  const payload: PoCreateApiRequest = {
    vendorCode: input.vendorId,
    targetWarehouseCode: input.warehouseId,
    note: input.memo?.trim() || undefined,
    confirm,
    lines: input.lines.map((l) => ({ sku: l.partCode, quantity: l.qty })),
  };
  const { data } = await api.post<PoCreateApiResponse>("/purchase-orders", payload);
  return { poNo: data.poNumber };
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createOrder,
    // refetchType: "all" — 비활성(목록 미마운트) 쿼리도 즉시 refetch해 통계까지 최신화
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"], refetchType: "all" });
      toastSuccess("발주를 등록했습니다.");
    },
  });
}

// 발주 수정 요청 (PurchaseOrderUpdateRequest) — poNumber는 URL 경로로만 전달, 바디엔 없음
interface PoUpdateApiRequest {
  vendorCode: string;
  targetWarehouseCode: string;
  note?: string;
  lines: { sku: string; quantity: number }[];
}

export interface UpdateOrderArgs {
  poNo: string; // 수정 대상 식별자 (PO-...)
  input: CreateOrderInput;
}

async function updateOrder({ poNo, input }: UpdateOrderArgs): Promise<{ poNo: string }> {
  const payload: PoUpdateApiRequest = {
    vendorCode: input.vendorId,
    targetWarehouseCode: input.warehouseId,
    note: input.memo?.trim() || undefined,
    lines: input.lines.map((l) => ({ sku: l.partCode, quantity: l.qty })),
  };
  await api.put(`/purchase-orders/${poNo}`, payload);
  return { poNo };
}

export function useUpdateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateOrder,
    onSuccess: ({ poNo }) => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["purchase-orders", poNo] });
    },
  });
}

// 발주 확정 — DRAFT → CONFIRMED (PATCH /{poNumber}/confirm, 바디 없음)
async function confirmOrder(poNo: string): Promise<{ poNo: string }> {
  await api.patch(`/purchase-orders/${poNo}/confirm`);
  return { poNo };
}

export function useConfirmOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: confirmOrder,
    onSuccess: ({ poNo }) => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["purchase-orders", poNo] });
      toastSuccess("발주를 확정했습니다.");
    },
  });
}

// 발주 취소 — DRAFT/CONFIRMED → CANCELED (PATCH /{poNumber}/cancel, 바디 없음)
async function cancelOrder(poNo: string): Promise<{ poNo: string }> {
  await api.patch(`/purchase-orders/${poNo}/cancel`);
  return { poNo };
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: cancelOrder,
    onSuccess: ({ poNo }) => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["purchase-orders", poNo] });
      toastSuccess("발주를 취소했습니다.");
    },
  });
}

// 발주 반려 — DRAFT → REJECTED (PATCH /{poNumber}/reject, 사유 필수)
async function rejectOrder({
  poNo,
  reason,
}: {
  poNo: string;
  reason: string;
}): Promise<{ poNo: string }> {
  await api.patch(`/purchase-orders/${poNo}/reject`, { reason });
  return { poNo };
}

export function useRejectOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: rejectOrder,
    onSuccess: ({ poNo }) => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"], refetchType: "all" });
      qc.invalidateQueries({ queryKey: ["purchase-orders", poNo] });
      toastSuccess("발주를 반려했습니다.");
    },
  });
}

export interface ReceiveOrderInput {
  id: string;
  receivedAt: string;
  lines: { partCode: string; qty: number }[];
}

// PATCH /api/purchase-orders/{poNumber}/receive — CONFIRMED→RECEIVED 전이(204).
// 백엔드가 모든 라인을 전량 입고 처리하므로 receivedAt만 전송한다(lines는 백엔드 미사용).
async function receiveOrder(input: ReceiveOrderInput): Promise<void> {
  await api.patch(`/purchase-orders/${input.id}/receive`, { receivedAt: input.receivedAt });
}

export function useReceiveOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: receiveOrder,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
      toastSuccess("입고 처리했습니다.");
    },
  });
}

// 발주 삭제 — DRAFT 전용 물리 삭제 (DELETE /{poNumber})
async function deleteOrder(poNo: string): Promise<void> {
  await api.delete(`/purchase-orders/${poNo}`);
}

export function useDeleteOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteOrder,
    onSuccess: (_data, poNo) => {
      // 삭제된 상세는 캐시에서 제거.
      qc.removeQueries({ queryKey: ["purchase-orders", poNo] });
      // 목록·통계만 갱신. ["purchase-orders"] 전체 무효화는 prefix 매칭이라 삭제된
      // 상세 키 ["purchase-orders", poNo]까지 잡아 재조회→404→토스트가 떴다.
      // 삭제된 poNo의 상세만 제외하고 나머지(목록 등)는 갱신.
      qc.invalidateQueries({
        predicate: (q) => q.queryKey[0] === "purchase-orders" && q.queryKey[1] !== poNo,
        refetchType: "all",
      });
    },
  });
}
