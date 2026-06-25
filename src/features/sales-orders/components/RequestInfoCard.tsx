import type { ReactNode } from "react";

import type { SalesOrderDetail } from "../api/salesOrders";

function InfoItem({ label, main, sub }: { label: string; main: string; sub?: string | null }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{main}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  );
}

interface Props {
  order: SalesOrderDetail;
  dateLabel: string; // 요청일 / 배송 시작일 / 반려일 / 배송 완료일
  dateValue: string | null;
  actorLabel: string; // 승인자 / 반려자 / 입고 등록자
  actorValue: string; // "미정" 또는 이름
  hqWarehouse?: ReactNode; // "본사 창고" 슬롯 (드롭다운/미정). undefined면 행 숨김(REJECTED)
}

// 요청 정보 카드 — 상태별로 날짜/담당자 라벨과 본사 창고 노출 여부가 달라진다.
export function RequestInfoCard({
  order,
  dateLabel,
  dateValue,
  actorLabel,
  actorValue,
  hqWarehouse,
}: Props) {
  return (
    <div className="rounded-lg border border-zinc-300 p-5 dark:border-zinc-700">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">요청 정보</p>
        {order.lastModifiedAt && (
          <p className="text-xs text-muted-foreground">최종 수정 · {order.lastModifiedAt}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
        <InfoItem label="◇ 요청 지점" main={order.warehouse.name} sub={order.warehouse.code} />
        <InfoItem label="○ 요청자" main={order.requesterName ?? "—"} />
        <InfoItem label={`📅 ${dateLabel}`} main={dateValue ?? "—"} />
      </div>

      <div className="my-4 border-t" />

      <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
        <InfoItem label={`○ ${actorLabel}`} main={actorValue} />
        {hqWarehouse !== undefined && (
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">◇ 본사 창고</span>
            {hqWarehouse}
          </div>
        )}
      </div>
    </div>
  );
}
