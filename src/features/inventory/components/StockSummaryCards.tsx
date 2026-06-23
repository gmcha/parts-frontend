import { StatCard } from "@/components/common/StatCard";

import type { StockStatusCount } from "../schemas/stock";

interface Props {
  counts?: StockStatusCount;
  isLoading?: boolean;
}

const fmt = (n?: number) => (n === undefined ? "—" : n.toLocaleString("ko-KR"));

// 재고 건전성 분포 KPI — 발주가 필요한 부족·품절을 앞세워 행동을 유도한다.
// (최근 조정 건수 KPI는 재고 상태가 아닌 관리 행위라 제외)
export function StockSummaryCards({ counts, isLoading }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="총 SKU" value={isLoading ? "…" : fmt(counts?.total)} sub="활성 부품 기준" />
      <StatCard
        label="부족 재고"
        value={isLoading ? "…" : fmt(counts?.shortage)}
        sub="안전재고 미만 · 발주 필요"
        danger
      />
      <StatCard
        label="품절 재고"
        value={isLoading ? "…" : fmt(counts?.none)}
        sub="0EA · 긴급"
        danger
      />
      <StatCard
        label="정상 재고"
        value={isLoading ? "…" : fmt(counts?.normal)}
        sub="안전재고 이상"
      />
    </div>
  );
}
