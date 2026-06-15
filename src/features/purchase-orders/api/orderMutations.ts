import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { CreateOrderInput } from "../schemas/order";

// ───────── 임시 목업 (백엔드 연동 전까지) ─────────
async function createOrder(input: CreateOrderInput): Promise<{ id: string; poNo: string }> {
  // ▼ 실제 백엔드 연동 시엔 이 두 줄로 교체:
  //   const { data } = await api.post('/purchase-orders', input)
  //   return data
  await new Promise((r) => setTimeout(r, 400)); // 네트워크 흉내
  void input;
  return { id: String(Date.now()), poNo: "PO-2026-0422" };
}
// ──────────────────────────────────────────────────

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createOrder,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase-orders"] }),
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
