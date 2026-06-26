import { StatCard } from "@/components/common/StatCard";

import type { StockCountsByType } from "../api/stocks";
import type { StockStatus, StockStatusCount } from "../schemas/stock";

interface Props {
  /** branch/hq: 소속 전체 부족/품절. */
  counts?: StockStatusCount;
  /** admin: 본사·지점 분리 집계. 주면 4카드(통합)로 렌더. */
  byType?: StockCountsByType;
  isLoading?: boolean;
  /** 카드 클릭 시 해당 상태로 목록 필터. 현재 선택 상태는 active 표시. */
  activeStatus?: StockStatus | "ALL";
  onSelectStatus?: (status: StockStatus) => void;
}

const fmt = (n?: number, loading?: boolean) =>
  loading ? "…" : n === undefined ? "—" : n.toLocaleString("ko-KR");

// 재고 건전성 KPI — 발주가 필요한 부족·품절만 노출(총 SKU·정상 재고는 제외).
// admin은 본사/지점을 분리해 통합으로 보여준다.
export function StockSummaryCards({
  counts,
  byType,
  isLoading,
  activeStatus,
  onSelectStatus,
}: Props) {
  const select = (s: StockStatus) => (onSelectStatus ? () => onSelectStatus(s) : undefined);

  if (byType) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="본사 부족 재고"
          value={fmt(byType.hq.shortage, isLoading)}
          unit="건"
          sub="안전재고 미만"
          danger
          onClick={select("SHORTAGE")}
          active={activeStatus === "SHORTAGE"}
        />
        <StatCard
          label="본사 품절 재고"
          value={fmt(byType.hq.none, isLoading)}
          unit="건"
          sub="현재고 0"
          danger
          onClick={select("NONE")}
          active={activeStatus === "NONE"}
        />
        <StatCard
          label="지점 부족 재고"
          value={fmt(byType.dealer.shortage, isLoading)}
          unit="건"
          sub="안전재고 미만"
          danger
          onClick={select("SHORTAGE")}
          active={activeStatus === "SHORTAGE"}
        />
        <StatCard
          label="지점 품절 재고"
          value={fmt(byType.dealer.none, isLoading)}
          unit="건"
          sub="현재고 0"
          danger
          onClick={select("NONE")}
          active={activeStatus === "NONE"}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4">
      <StatCard
        label="부족 재고"
        value={fmt(counts?.shortage, isLoading)}
        unit="건"
        sub="안전재고 미만 · 발주 필요"
        danger
        onClick={select("SHORTAGE")}
        active={activeStatus === "SHORTAGE"}
      />
      <StatCard
        label="품절 재고"
        value={fmt(counts?.none, isLoading)}
        unit="건"
        sub="현재고 0 · 긴급"
        danger
        onClick={select("NONE")}
        active={activeStatus === "NONE"}
      />
    </div>
  );
}
