import { StatCard } from "@/components/common/StatCard";

import type { OrderStats } from "../api/orders";
import type { OrderStatus } from "../schemas/order";

interface Props {
  stats?: OrderStats;
  isLoading: boolean;
  onStatusClick?: (status: OrderStatus) => void;
}

const CARDS: {
  key: keyof OrderStats;
  label: string;
  unit: string;
  hint?: string;
  highlight?: boolean;
  status?: OrderStatus; // 지정 시 카드 클릭 → 해당 상태로 목록 필터
}[] = [
  { key: "total", label: "전체 PO", unit: "건", hint: "취소 제외" },
  { key: "pendingApproval", label: "승인 대기", unit: "건", status: "DRAFT" },
  {
    key: "arriving",
    label: "입고 처리 필요",
    unit: "건",
    hint: "승인됨·미입고",
    status: "CONFIRMED",
  },
  { key: "overdueCount", label: "지연", unit: "건", highlight: true },
];

export function OrderStatsCards({ stats, isLoading, onStatusClick }: Props) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {CARDS.map((c) => {
        const card = (
          <StatCard
            danger={c.highlight}
            label={
              <>
                {c.label}
                {c.hint && (
                  <span className="ml-1 text-xs text-muted-foreground/70">· {c.hint}</span>
                )}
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
        );

        // 공통 StatCard(타 도메인 공유)는 수정하지 않고, 클릭은 래퍼 버튼으로 처리.
        const status = c.status;
        return status && onStatusClick ? (
          <button
            key={c.key}
            type="button"
            onClick={() => onStatusClick(status)}
            aria-label={`${c.label} 목록 보기`}
            className="block rounded-lg text-left transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {card}
          </button>
        ) : (
          <div key={c.key}>{card}</div>
        );
      })}
    </div>
  );
}
