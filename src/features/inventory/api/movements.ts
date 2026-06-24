import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";
import { parseRows } from "@/lib/zodList";

import type { Movement, MovementType } from "../schemas/movement";
import { movementSchema } from "../schemas/movement";

export interface MovementReportParams {
  sku?: string;
  warehouseId?: number;
  type?: MovementType;
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
  page: number;
  pageSize: number;
}

export interface MovementReportResult {
  items: Movement[];
  total: number;
  totalPages: number;
}

interface MovementPageApiResponse {
  content: unknown[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// YYYY-MM-DD(로컬) → OffsetDateTime ISO. from=하루 시작, to=하루 끝. 없으면 undefined.
function toIso(date: string | undefined, end: boolean): string | undefined {
  if (!date) return undefined;
  return new Date(`${date}T${end ? "23:59:59.999" : "00:00:00"}`).toISOString();
}

function reportQueryParams(p: MovementReportParams) {
  return {
    sku: p.sku?.trim() || undefined,
    warehouseId: p.warehouseId,
    type: p.type,
    from: toIso(p.from, false),
    to: toIso(p.to, true),
  };
}

// GET /api/stock-movements/report — flat condition + pageable(createdAt desc 기본), page 1-base→0-base
async function fetchMovementReport(params: MovementReportParams): Promise<MovementReportResult> {
  const { data } = await api.get<MovementPageApiResponse>("/stock-movements/report", {
    params: { ...reportQueryParams(params), page: params.page - 1, size: params.pageSize },
  });
  return {
    items: parseRows(data.content, movementSchema, "movement"),
    total: data.totalElements,
    totalPages: data.totalPages,
  };
}

export function useMovementReport(params: MovementReportParams, enabled = true) {
  return useQuery({
    queryKey: ["stock-movements", "report", params],
    queryFn: () => fetchMovementReport(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}
