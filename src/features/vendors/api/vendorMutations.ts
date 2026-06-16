import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { CreateVendorInput, DeactivateVendorInput, Vendor } from "../schemas/vendor";

// ───────── 임시 목업 (백엔드 연동 전까지) ─────────
async function createVendor(input: CreateVendorInput): Promise<Vendor> {
  // ▼ 실제 백엔드 연동 시엔 이 두 줄로 교체:
  //   const { data } = await api.post('/vendors', input)
  //   return data
  await new Promise((r) => setTimeout(r, 400)); // 네트워크 흉내
  return {
    id: String(Date.now()),
    code: "VD-NEW",
    bizNo: "000-00-00000",
    status: "ACTIVE",
    activePoCount: 0,
    revenue30d: 0,
    createdAt: new Date().toISOString().slice(0, 10),
    updatedAt: new Date().toISOString().slice(0, 10),
    deactivation: null,
    ...input,
  };
}
// ──────────────────────────────────────────────────

// ───────── 임시 목업 (백엔드 연동 전까지) ─────────
interface UpdateVendorArgs {
  id: string;
  input: CreateVendorInput;
}

async function updateVendor({ id }: UpdateVendorArgs): Promise<void> {
  // ▼ 실제 백엔드 연동 시엔 이 줄로 교체:
  //   await api.patch(`/vendors/${id}`, input)
  await new Promise((r) => setTimeout(r, 400)); // 네트워크 흉내
  void id;
}

interface DeactivateArgs {
  id: string;
  input: DeactivateVendorInput;
}

async function deactivateVendor({ id }: DeactivateArgs): Promise<void> {
  // ▼ 실제 백엔드 연동 시엔 이 줄로 교체:
  //   await api.patch(`/vendors/${id}/deactivate`, input)
  await new Promise((r) => setTimeout(r, 400));
  void id;
}

async function activateVendor(id: string): Promise<void> {
  // ▼ 실제 백엔드 연동 시엔 이 줄로 교체:
  //   await api.patch(`/vendors/${id}/activate`)
  await new Promise((r) => setTimeout(r, 300));
  void id;
}
// ──────────────────────────────────────────────────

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
