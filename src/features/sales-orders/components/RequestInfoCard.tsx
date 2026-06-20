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

// REQUESTED 요청 정보 카드 — 요청 지점/요청자/요청일 + 승인자/수신 창고.
// recvWarehouse 슬롯으로 승인 화면(드롭다운) / 상세(미정 텍스트)를 모두 처리한다.
export function RequestInfoCard({
  order,
  recvWarehouse,
}: {
  order: SalesOrderDetail;
  recvWarehouse: ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">요청 정보</p>
        {order.lastModifiedAt && (
          <p className="text-xs text-muted-foreground">최종 수정 · {order.lastModifiedAt}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
        <InfoItem label="◇ 요청 지점" main={order.warehouse.name} sub={order.warehouse.code} />
        <InfoItem label="○ 요청자" main={order.requesterName ?? "—"} />
        <InfoItem label="📅 요청일" main={order.requestedAt ?? "—"} />
      </div>

      <div className="my-4 border-t" />

      <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
        <InfoItem label="○ 승인자" main="미승인" />
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">◇ 수신 창고</span>
          {recvWarehouse}
        </div>
      </div>
    </div>
  );
}
