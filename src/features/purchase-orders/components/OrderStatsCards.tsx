import type { OrderStats } from "../api/orders";

interface Props {
  stats?: OrderStats;
  isLoading: boolean;
}

const CARDS: { key: keyof OrderStats; label: string; unit: string }[] = [
  { key: "total", label: "전체 PO", unit: "건" },
  { key: "pendingApproval", label: "승인 대기", unit: "건" },
  { key: "arriving", label: "도착 예정", unit: "건" },
];

export function OrderStatsCards({ stats, isLoading }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {CARDS.map((c) => (
        <div key={c.key} className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">{c.label}</p>
          <p className="mt-2 text-3xl font-bold">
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
