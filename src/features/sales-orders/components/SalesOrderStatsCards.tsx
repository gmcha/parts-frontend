import type { SalesOrderStats } from "../api/salesOrders";

interface Props {
  stats?: SalesOrderStats;
  isLoading: boolean;
}

const CARDS: { key: keyof SalesOrderStats; label: string; hint?: string }[] = [
  { key: "total", label: "전체 요청", hint: "취소 제외" },
  { key: "requested", label: "승인 대기" },
  { key: "shipped", label: "도착 대기" },
];

export function SalesOrderStatsCards({ stats, isLoading }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {CARDS.map((c) => (
        <div key={c.key} className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            {c.label}
            {c.hint && <span className="ml-1 text-xs text-muted-foreground/70">· {c.hint}</span>}
          </p>
          <p className="mt-2 text-3xl font-bold">
            {isLoading || !stats ? "—" : stats[c.key].toLocaleString("ko-KR")}
          </p>
        </div>
      ))}
    </div>
  );
}
