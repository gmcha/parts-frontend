import type { OrderStats } from "../api/orders";

interface Props {
  stats?: OrderStats;
  isLoading: boolean;
}

const CARDS: {
  key: keyof OrderStats;
  label: string;
  unit: string;
  hint?: string;
  highlight?: boolean;
}[] = [
  { key: "total", label: "전체 PO", unit: "건", hint: "취소 제외" },
  { key: "pendingApproval", label: "승인 대기", unit: "건" },
  { key: "arriving", label: "도착 예정", unit: "건" },
  { key: "overdueCount", label: "지연", unit: "건", highlight: true },
];

export function OrderStatsCards({ stats, isLoading }: Props) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {CARDS.map((c) => (
        <div key={c.key} className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            {c.label}
            {c.hint && <span className="ml-1 text-xs text-muted-foreground/70">· {c.hint}</span>}
          </p>
          <p className={`mt-2 text-3xl font-bold ${c.highlight ? "text-red-600" : ""}`}>
            {isLoading || !stats ? (
              "—"
            ) : (
              <>
                {stats[c.key].toLocaleString("ko-KR")}
                <span className="ml-1 text-base font-medium text-muted-foreground">{c.unit}</span>
              </>
            )}
          </p>
        </div>
      ))}
    </div>
  );
}
