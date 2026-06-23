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
    <div className="rounded-lg border border-border/50 bg-card/50 p-5">
      <p className="text-sm font-semibold text-foreground/80">{label}</p>
      <p
        className={`mt-2 text-3xl font-bold tabular-nums ${danger ? "text-red-600" : "text-foreground"}`}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs font-medium text-muted-foreground">{sub}</p>}
    </div>
  );
}
