import { StatCard } from "@/components/common/StatCard";

import type { StockStatusCount } from "../schemas/stock";

interface Props {
  counts?: StockStatusCount;
  recentAdjustCount?: number;
  isLoading?: boolean;
}

const fmt = (n?: number) => (n === undefined ? "—" : n.toLocaleString("ko-KR"));

// 부족 재고 추세(↑11)는 비교 기준 데이터가 없어 제외 (docs B1)
export function StockSummaryCards({ counts, recentAdjustCount, isLoading }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="총 SKU" value={isLoading ? "…" : fmt(counts?.total)} sub="활성 부품 기준" />
      <StatCard
        label="부족 재고"
        value={isLoading ? "…" : fmt(counts?.shortage)}
        sub="안전재고 미만"
        danger
      />
      <StatCard label="품절 재고" value={isLoading ? "…" : fmt(counts?.none)} sub="0EA" />
      <StatCard
        label="최근 7일 조정 건수"
        value={isLoading ? "…" : fmt(recentAdjustCount)}
        sub="실사·보정"
      />
    </div>
  );
}
