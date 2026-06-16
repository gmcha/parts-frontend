import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { CreateOrderInput } from "../schemas/order";

// 발주 등록 요청 (PurchaseOrderCreateRequest)
interface PoCreateApiRequest {
  vendorCode: string;
  targetWarehouseCode: string;
  expectedArrival: string; // OffsetDateTime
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

// "2026-06-20"(date input) → "2026-06-20T00:00:00+09:00" (KST OffsetDateTime)
function toExpectedArrival(date: string): string {
  return `${date}T00:00:00+09:00`;
}

async function createOrder({ input, confirm }: CreateOrderArgs): Promise<{ poNo: string }> {
  const payload: PoCreateApiRequest = {
    vendorCode: input.vendorId,
    targetWarehouseCode: input.warehouseId,
    expectedArrival: toExpectedArrival(input.expectedAt),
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase-orders"], refetchType: "all" }),
  });
}

// 발주 수정 요청 (PurchaseOrderUpdateRequest) — poNumber는 URL 경로로만 전달, 바디엔 없음
interface PoUpdateApiRequest {
  vendorCode: string;
  targetWarehouseCode: string;
  expectedArrival: string;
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
    expectedArrival: toExpectedArrival(input.expectedAt),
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
    },
  });
}

// ───────── 임시 목업 (백엔드 연동 전까지) ─────────
export interface ReceiveOrderInput {
  id: string;
  receivedAt: string;
  lines: { partCode: string; qty: number }[];
}

async function receiveOrder(input: ReceiveOrderInput): Promise<void> {
  // ▼ 실제 백엔드 연동 시엔 이 줄로 교체:
  //   await api.post(`/purchase-orders/${input.id}/receive`, input)
  await new Promise((r) => setTimeout(r, 400));
  void input;
}
// ──────────────────────────────────────────────────

export function useReceiveOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: receiveOrder,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}

// ───────── 임시 목업 (백엔드 연동 전까지) ─────────
async function deleteOrder(id: string): Promise<void> {
  // ▼ 실제 백엔드 연동 시엔 이 줄로 교체:
  //   await api.delete(`/purchase-orders/${id}`)
  await new Promise((r) => setTimeout(r, 400));
  void id;
}
// ──────────────────────────────────────────────────

export function useDeleteOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteOrder,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}
