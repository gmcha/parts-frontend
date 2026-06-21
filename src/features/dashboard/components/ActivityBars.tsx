import type { DailyActivity } from "../api/dashboard";

interface Props {
  data: DailyActivity[];
  total: { inbound: number; outbound: number; adjust: number; total: number };
  blurred?: boolean;
}

/** 최근 7일 입고/출고/조정 누적 막대 (CSS 기반, 차트 라이브러리 없이). */
export function ActivityBars({ data, total, blurred }: Props) {
  const max = Math.max(...data.map((d) => d.inbound + d.outbound + d.adjust), 1);

  return (
    <div className="rounded-lg border border-border/40 p-5">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium text-muted-foreground">최근 7일 활동</p>
        <p className="text-2xl font-bold">
          {total.total.toLocaleString()}
          <span className="ml-1 text-sm font-normal text-muted-foreground">건</span>
        </p>
      </div>

      <div className={`mt-4 ${blurred ? "pointer-events-none blur-sm select-none" : ""}`}>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <Legend color="bg-blue-600" label="입고" />
          <Legend color="bg-blue-300" label="출고" />
          <Legend color="bg-amber-200" label="조정" />
        </div>

        <div className="mt-3 flex h-40 items-end justify-between gap-2">
          {data.map((d) => {
            const h = (n: number) => `${(n / max) * 100}%`;
            return (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-36 w-full flex-col-reverse overflow-hidden rounded-md">
                  <div className="w-full bg-blue-600" style={{ height: h(d.inbound) }} />
                  <div className="w-full bg-blue-300" style={{ height: h(d.outbound) }} />
                  <div className="w-full bg-amber-200" style={{ height: h(d.adjust) }} />
                </div>
                <span className="text-xs text-muted-foreground">{d.day}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t pt-3 text-center">
          <Tot label="입고" value={total.inbound} />
          <Tot label="출고" value={total.outbound} />
          <Tot label="조정" value={total.adjust} />
        </div>
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`size-2.5 rounded-sm ${color}`} />
      {label}
    </span>
  );
}

function Tot({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-bold">{value.toLocaleString()}</p>
    </div>
  );
}
