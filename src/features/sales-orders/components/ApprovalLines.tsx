import { ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { AvailabilityLine } from "../api/salesOrders";
import type { SalesOrderLineInput } from "../schemas/salesOrder";
import { AvailabilityBadge } from "./AvailabilityBadge";

const COLS = "grid-cols-[minmax(10rem,1fr)_90px_110px_140px_120px]";

interface Props {
  lines: SalesOrderLineInput[];
  availabilityBySku: Record<string, AvailabilityLine>;
  shortageLineCount?: number; // 가용성 조회됐을 때만 전달
  onPurchaseShortage?: () => void; // 부족분 발주 다이얼로그 열기 (수신 창고 선택 시에만)
}

// 승인 화면용 요청 품목 — 가용재고/상태 컬럼(수신 창고 선택 시 채워짐).
export function ApprovalLines({
  lines,
  availabilityBySku,
  shortageLineCount,
  onPurchaseShortage,
}: Props) {
  const hasShortage = shortageLineCount != null && shortageLineCount > 0;
  return (
    <div className="rounded-lg border border-zinc-300 dark:border-zinc-700">
      <div className="flex items-center gap-2 px-5 py-4">
        <p className="text-sm font-medium">요청 품목</p>
        <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {lines.length} 라인
        </span>
        {hasShortage && (
          <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
            {shortageLineCount}건 재고 부족
          </span>
        )}
        {hasShortage && onPurchaseShortage && (
          <Button size="sm" className="ml-auto gap-1.5" onClick={onPurchaseShortage}>
            <ShoppingCart className="size-4" />
            부족분 발주
          </Button>
        )}
      </div>

      <div className="overflow-x-auto">
        <div
          className={`grid ${COLS} items-center gap-3 border-y bg-muted/30 px-5 py-2 text-xs text-muted-foreground`}
        >
          <span className="px-1">부품</span>
          <span className="text-center">단위</span>
          <span className="text-center">요청 수량</span>
          <span className="text-right">가용 재고</span>
          <span className="text-center">상태</span>
        </div>

        {lines.map((line) => {
          const av = availabilityBySku[line.sku];
          const shortage = av?.availability === "SHORTAGE";
          return (
            <div
              key={line.sku}
              className={`grid ${COLS} items-center gap-3 border-b px-5 py-3 ${
                shortage ? "bg-red-50/40" : ""
              }`}
            >
              <div className="min-w-0 px-1">
                <p className="truncate text-sm font-medium">{line.name || line.sku}</p>
                <p className="text-xs text-muted-foreground">{line.sku}</p>
              </div>
              <span className="text-center text-sm text-muted-foreground">{line.unit || "—"}</span>
              <span className="text-center text-sm font-medium">
                {line.qty.toLocaleString("ko-KR")}
              </span>
              <div className="text-right text-sm">
                {av ? (
                  <>
                    <span className={shortage ? "font-semibold text-red-600" : "font-medium"}>
                      {av.availableStock.toLocaleString("ko-KR")}
                    </span>{" "}
                    <span className="text-xs text-muted-foreground">{line.unit}</span>
                    {shortage && (
                      <p className="text-xs font-medium text-red-600">
                        부족 − {av.shortageQuantity.toLocaleString("ko-KR")}
                      </p>
                    )}
                  </>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </div>
              <div className="flex justify-center">
                <AvailabilityBadge status={av?.availability} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
