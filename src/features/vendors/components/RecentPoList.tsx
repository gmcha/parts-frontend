import type { RecentPo } from "../schemas/vendor";
import { PoStatusBadge } from "./PoStatusBadge";

export function RecentPoList({
  data,
  isLoading,
  isError,
}: {
  data: RecentPo[];
  isLoading?: boolean;
  isError?: boolean;
}) {
  const message = isLoading
    ? "불러오는 중…"
    : isError
      ? "최근 PO를 불러오지 못했습니다."
      : data.length === 0
        ? "최근 발주 내역이 없습니다."
        : null;

  return (
    <div className="rounded-lg border border-border/40 p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium">최근 PO</p>
      </div>
      {message ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{message}</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {data.map((po) => (
            <li key={po.poNo} className="flex items-center justify-between gap-2 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">{po.poNo}</span>
                  <PoStatusBadge status={po.status} />
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{po.date}</p>
              </div>
              <span className="shrink-0 text-sm font-semibold">
                ₩ {po.amount.toLocaleString("ko-KR")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
