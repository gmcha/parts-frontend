import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { CreateWarehouseInput, UpdateWarehouseInput } from "../schemas/warehouse";

// POST /api/warehouses (WarehouseCreateRequest {code,name,type,address})
async function createWarehouse(input: CreateWarehouseInput): Promise<void> {
  await api.post("/warehouses", input);
}

// PATCH /api/warehouses/{code} (WarehouseUpdateRequest {name,address}) — 코드·유형은 변경 불가
interface UpdateWarehouseArgs {
  code: string;
  input: UpdateWarehouseInput;
}

async function updateWarehouse({ code, input }: UpdateWarehouseArgs): Promise<void> {
  await api.patch(`/warehouses/${encodeURIComponent(code)}`, input);
}

// POST /api/warehouses/{code}/activate
async function activateWarehouse(code: string): Promise<void> {
  await api.post(`/warehouses/${encodeURIComponent(code)}/activate`);
}

// POST /api/warehouses/{code}/deactivate
async function deactivateWarehouse(code: string): Promise<void> {
  await api.post(`/warehouses/${encodeURIComponent(code)}/deactivate`);
}

export function useCreateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createWarehouse,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["warehouses"], refetchType: "all" }),
  });
}

export function useUpdateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateWarehouse,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["warehouses"], refetchType: "all" }),
  });
}

export function useActivateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: activateWarehouse,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["warehouses"], refetchType: "all" }),
  });
}

export function useDeactivateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deactivateWarehouse,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["warehouses"], refetchType: "all" }),
  });
}
