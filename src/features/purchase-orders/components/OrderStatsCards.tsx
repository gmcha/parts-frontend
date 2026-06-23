import { StatCard } from "@/components/common/StatCard";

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
  { key: "total", label: "진행 중인 구매", unit: "건", hint: "취소 제외" },
  { key: "pendingApproval", label: "구매 승인 대기", unit: "건" },
  { key: "arriving", label: "입고 처리 대기", unit: "건" },
  { key: "overdueCount", label: "지연", unit: "건", highlight: true },
];

export function OrderStatsCards({ stats, isLoading }: Props) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {CARDS.map((c) => (
        <StatCard
          key={c.key}
          danger={c.highlight}
          label={
            <>
              {c.label}
              {c.hint && <span className="ml-1 text-xs text-muted-foreground/70">· {c.hint}</span>}
            </>
          }
          value={
            isLoading || !stats ? (
              "—"
            ) : (
              <>
                {stats[c.key].toLocaleString("ko-KR")}
                <span className="ml-1 text-base font-medium text-muted-foreground">{c.unit}</span>
              </>
            )
          }
        />
      ))}
    </div>
  );
}
