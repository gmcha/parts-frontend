import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type { CreateVendorInput, DeactivateVendorInput } from "../schemas/vendor";

// POST /api/vendors — 화면의 대표자(ceo)는 백엔드 contactPerson으로, startedAt은 백엔드 미수용이라 전송 안 함
async function createVendor(input: CreateVendorInput): Promise<void> {
  await api.post("/vendors", {
    name: input.name,
    contactPerson: input.ceo,
    phone: input.phone,
    address: input.address,
  });
}

// PUT /api/vendors/{code}
interface UpdateVendorArgs {
  code: string;
  input: CreateVendorInput;
}

async function updateVendor({ code, input }: UpdateVendorArgs): Promise<void> {
  await api.put(`/vendors/${code}`, {
    name: input.name,
    contactPerson: input.ceo,
    phone: input.phone,
    address: input.address,
  });
}

// PATCH /api/vendors/{code}/active — 비활성(active=false) + 사유 카테고리(reasonCode)·메모(reason)
interface DeactivateArgs {
  code: string;
  input: DeactivateVendorInput;
}

async function deactivateVendor({ code, input }: DeactivateArgs): Promise<void> {
  await api.patch(`/vendors/${code}/active`, {
    active: false,
    reasonCode: input.reason,
    reason: input.note ?? null,
  });
}

// PATCH /api/vendors/{code}/active — 재활성(active=true)
async function activateVendor(code: string): Promise<void> {
  await api.patch(`/vendors/${code}/active`, { active: true });
}

export function useCreateVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createVendor,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }),
  });
}

export function useUpdateVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateVendor,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }),
  });
}

export function useDeactivateVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deactivateVendor,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }),
  });
}

export function useActivateVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: activateVendor,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }),
  });
}
