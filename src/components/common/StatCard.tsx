import type { ReactNode } from "react";

interface Props {
  label: ReactNode;
  value: ReactNode;
  /** 값 뒤 단위(예: "건"). 값이 없거나 "—"이면 표시 안 함. 숫자보다 작고 흐리게 붙는다. */
  unit?: string;
  sub?: ReactNode;
  danger?: boolean;
}

/** 통계 카드 공통. 대시보드·목록 상단 통계 모두 사용. */
export function StatCard({ label, value, unit, sub, danger }: Props) {
  const showUnit = unit != null && value != null && value !== "—";
  return (
    <div className="rounded-lg border border-border/50 bg-card/50 p-5">
      <p className="text-sm font-semibold text-foreground/80">{label}</p>
      <p
        className={`mt-2 text-3xl font-bold tracking-tight tabular-nums ${danger ? "text-red-600" : "text-foreground"}`}
      >
        {value}
        {showUnit && (
          <span className="ml-1 text-base font-medium text-muted-foreground">{unit}</span>
        )}
      </p>
      {sub && <p className="mt-1 text-xs font-medium text-muted-foreground">{sub}</p>}
    </div>
  );
}
