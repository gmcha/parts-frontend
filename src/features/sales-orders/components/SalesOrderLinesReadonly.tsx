import type { SalesOrderLineInput } from "../schemas/salesOrder";
import { StockBadge } from "./StockBadge";

// 요청 품목 카드 — 수정 폼(SalesOrderFormLines)과 같은 레이아웃의 읽기 전용 버전.
// showStock=false면 현재고/안전재고 컬럼을 숨긴다(REQUESTED 상세 등).
export function SalesOrderLinesReadonly({
  lines,
  showStock = true,
}: {
  lines: SalesOrderLineInput[];
  showStock?: boolean;
}) {
  // 부품 칸은 최소폭(min-content까지 쪼그라들어 코드가 하이픈마다 줄바꿈되던 문제 방지)을 두고,
  // 전체가 안 맞으면 본문을 가로 스크롤(아래 overflow-x-auto)로 처리한다.
  const cols = showStock
    ? "grid-cols-[minmax(10rem,1fr)_70px_90px_90px_90px_110px_120px]"
    : "grid-cols-[minmax(10rem,1fr)_70px_90px_110px_120px]";
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const totalAmount = lines.reduce(
    (sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
    0,
  );

  return (
    <div className="rounded-lg border border-border/40">
      <div className="flex items-center justify-between px-5 py-4">
        <p className="text-sm font-medium">요청 품목</p>
        <p className="text-sm text-muted-foreground">
          총 라인 {lines.length}건 · 총 수량 {totalQty.toLocaleString("ko-KR")} · 총 금액{" "}
          <span className="font-semibold text-foreground">
            ₩{totalAmount.toLocaleString("ko-KR")}
          </span>
        </p>
      </div>

      <div className="overflow-x-auto">
        <div
          className={`grid ${cols} items-center gap-3 border-y bg-muted/30 px-5 py-2 text-xs text-muted-foreground`}
        >
          <span className="px-1">부품</span>
          <span className="text-center">단위</span>
          <span className="text-center">요청 수량</span>
          {showStock && <span className="text-center">현재고</span>}
          {showStock && <span className="text-center">안전재고</span>}
          <span className="text-right">단가</span>
          <span className="text-right">금액</span>
        </div>

        {lines.map((line, index) => {
          const amount = (Number(line.qty) || 0) * (Number(line.unitPrice) || 0);
          return (
            <div key={index} className={`grid ${cols} items-start gap-3 border-b px-5 py-3`}>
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
              {showStock && (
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
              )}
              {showStock && (
                <span className="flex h-9 items-center justify-center text-sm">
                  {line.safetyStock != null ? (
                    line.safetyStock
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </span>
              )}
              <span className="flex h-9 items-center justify-end text-sm text-muted-foreground">
                ₩{(Number(line.unitPrice) || 0).toLocaleString("ko-KR")}
              </span>
              <span className="flex h-9 items-center justify-end text-sm font-semibold">
                ₩{amount.toLocaleString("ko-KR")}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
