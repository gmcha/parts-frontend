import type { SalesOrderLineInput } from "../schemas/salesOrder";
import { StockBadge } from "./StockBadge";

const COLS = "grid-cols-[1fr_90px_110px_120px_120px]";

// 요청 품목 카드 — 수정 폼(SalesOrderFormLines)과 같은 레이아웃의 읽기 전용 버전.
export function SalesOrderLinesReadonly({ lines }: { lines: SalesOrderLineInput[] }) {
  return (
    <div className="rounded-xl border bg-card">
      <div className="flex items-center gap-2 px-5 py-4">
        <p className="text-sm font-medium">요청 품목</p>
        <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {lines.length} 라인
        </span>
      </div>

      <div
        className={`grid ${COLS} items-center gap-3 border-y bg-muted/30 px-5 py-2 text-xs text-muted-foreground`}
      >
        <span className="px-1">부품</span>
        <span className="text-center">단위</span>
        <span className="text-center">요청 수량</span>
        <span className="text-center">현재고</span>
        <span className="text-center">안전재고</span>
      </div>

      {lines.map((line, index) => (
        <div key={index} className={`grid ${COLS} items-start gap-3 border-b px-5 py-3`}>
          <div className="min-w-0 px-1">
            <p className="truncate text-sm font-medium">{line.name || line.sku}</p>
            <p className="text-xs text-muted-foreground">{line.sku}</p>
          </div>
          <span className="flex h-9 items-center justify-center text-sm text-muted-foreground">
            {line.unit || "—"}
          </span>
          <span className="flex h-9 items-center justify-center text-sm font-medium">
            {line.qty.toLocaleString("ko-KR")}
          </span>
          <div className="flex h-9 flex-col items-center justify-center leading-tight">
            {line.currentStock != null ? (
              <>
                <span className="text-sm font-semibold">{line.currentStock}</span>
                {line.stockLevel && <StockBadge level={line.stockLevel} />}
              </>
            ) : (
              <span className="text-sm text-muted-foreground">—</span>
            )}
          </div>
          <span className="flex h-9 items-center justify-center text-sm">
            {line.safetyStock != null ? (
              line.safetyStock
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}
