import type { z } from "zod";

/**
 * 목록 응답을 행 단위로 안전 파싱한다.
 * 한 행이 스키마와 안 맞아도 그 행만 버리고 나머지는 보여준다
 * (rows.map(schema.parse)는 한 행만 깨져도 목록 전체가 throw → 화면 blank).
 * 버린 행은 콘솔에 경고로 남긴다.
 */
export function parseRows<T>(rows: unknown[], schema: z.ZodType<T>, label = "row"): T[] {
  const out: T[] = [];
  for (const row of rows) {
    const r = schema.safeParse(row);
    if (r.success) out.push(r.data);
    else console.warn(`[parseRows] ${label} 스키마 불일치 — 해당 행 스킵`, r.error.issues, row);
  }
  return out;
}

/**
 * 행 매퍼(내부에서 schema.parse 하는 변환 함수)를 안전하게 돌린다.
 * 한 행 변환이 throw해도 그 행만 버리고 나머지는 보여준다.
 */
export function mapSafe<R, T>(rows: R[], fn: (row: R) => T, label = "row"): T[] {
  const out: T[] = [];
  for (const row of rows) {
    try {
      out.push(fn(row));
    } catch (e) {
      console.warn(`[mapSafe] ${label} 변환 실패 — 해당 행 스킵`, e, row);
    }
  }
  return out;
}
