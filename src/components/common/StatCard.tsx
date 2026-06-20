import type { ReactNode } from "react";

interface Props {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  danger?: boolean;
}

/** 통계 카드 공통. 대시보드·목록 상단 통계 모두 사용. */
export function StatCard({ label, value, sub, danger }: Props) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${danger ? "text-red-600" : ""}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
