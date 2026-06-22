import { StatCard } from "@/components/common/StatCard";

import type { VendorStats } from "../api/vendors";

interface Props {
  stats?: VendorStats;
  isLoading: boolean;
}

const CARDS: { key: keyof VendorStats; label: string; unit: string }[] = [
  { key: "total", label: "전체 공급사", unit: "개" },
  { key: "activePoTotal", label: "진행중 PO", unit: "건" },
  { key: "active", label: "활성 공급사", unit: "개" },
  { key: "inactive", label: "비활성 공급사", unit: "개" },
];

export function VendorStatsCards({ stats, isLoading }: Props) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {CARDS.map((c) => (
        <StatCard
          key={c.key}
          label={c.label}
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
