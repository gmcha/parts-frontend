import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { toastSuccess } from "@/lib/toast";

import type { CreatedItem, CreateItemInput, EditItemInput } from "../schemas/item";
import { createdItemSchema } from "../schemas/item";

// POST /api/items — 부품 추가. sku 중복 시 409.
async function createItem(input: CreateItemInput): Promise<CreatedItem> {
  const { data } = await api.post("/items", {
    sku: input.sku.trim(),
    name: input.name.trim(),
    category: input.category,
    unit: input.unit,
    safetyStock: input.safetyStock,
    unitPrice: input.unitPrice,
  });
  return createdItemSchema.parse(data);
}

// PUT /api/items/{sku} — 부품 수정. sku·name은 변경 불가라 본문에 보내지 않는다.
interface UpdateItemArgs {
  sku: string;
  input: EditItemInput;
}

async function updateItem({ sku, input }: UpdateItemArgs): Promise<CreatedItem> {
  const { data } = await api.put(`/items/${encodeURIComponent(sku)}`, {
    category: input.category,
    unit: input.unit,
    safetyStock: input.safetyStock,
    unitPrice: input.unitPrice,
  });
  return createdItemSchema.parse(data);
}

export function useCreateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createItem,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" });
      toastSuccess("부품을 등록했습니다.");
    },
  });
}

export function useUpdateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateItem,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" });
      toastSuccess("부품 정보를 수정했습니다.");
    },
  });
}

// PATCH /api/items/{sku}/state — 부품 활성/비활성 토글. 되돌릴 수 있어 사유 없음.
async function setItemActive(sku: string, active: boolean): Promise<void> {
  await api.patch(`/items/${encodeURIComponent(sku)}/state`, { active });
}

export function useDeactivateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sku: string) => setItemActive(sku, false),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" });
      toastSuccess("부품을 비활성화했습니다.");
    },
  });
}

export function useActivateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sku: string) => setItemActive(sku, true),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"], refetchType: "all" });
      toastSuccess("부품을 활성화했습니다.");
    },
  });
}
