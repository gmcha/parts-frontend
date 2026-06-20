export interface StatCard {
  label: string;
  value?: number;
  hint?: string;
}

// 카드 수에 맞는 그리드 (Tailwind가 정적 클래스를 스캔하도록 매핑)
const GRID: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
};

export function SalesOrderStatsCards({
  cards,
  isLoading,
}: {
  cards: StatCard[];
  isLoading: boolean;
}) {
  return (
    <div className={`grid grid-cols-1 gap-4 ${GRID[cards.length] ?? "sm:grid-cols-3"}`}>
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            {c.label}
            {c.hint && <span className="ml-1 text-xs text-muted-foreground/70">· {c.hint}</span>}
          </p>
          <p className="mt-2 text-3xl font-bold">
            {isLoading || c.value == null ? "—" : c.value.toLocaleString("ko-KR")}
          </p>
        </div>
      ))}
    </div>
  );
}
