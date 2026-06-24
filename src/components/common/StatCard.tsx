import type { ReactNode } from "react";

interface Props {
  label: ReactNode;
  value: ReactNode;
  /** 값 뒤 단위(예: "건"). 값이 없거나 "—"이면 표시 안 함. 숫자보다 작고 흐리게 붙는다. */
  unit?: string;
  sub?: ReactNode;
  danger?: boolean;
  /** 주면 카드가 클릭 가능해진다(목록 필터 등). */
  onClick?: () => void;
  /** 현재 선택된(활성) 카드 강조. */
  active?: boolean;
}

/** 통계 카드 공통. 대시보드·목록 상단 통계 모두 사용. */
export function StatCard({ label, value, unit, sub, danger, onClick, active }: Props) {
  const showUnit = unit != null && value != null && value !== "—";
  const clickable = onClick != null;
  return (
    <div
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`rounded-lg border p-5 transition-colors ${
        active
          ? "border-foreground/40 bg-muted ring-1 ring-foreground/15"
          : "border-border/50 bg-card/50"
      } ${clickable ? "cursor-pointer hover:border-foreground/30 hover:bg-muted/60" : ""}`}
    >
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
