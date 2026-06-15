import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { CreateVendorInput, Vendor } from "../schemas/vendor";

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
    ...input,
  };
}
// ──────────────────────────────────────────────────

export function useCreateVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createVendor,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }),
  });
}
