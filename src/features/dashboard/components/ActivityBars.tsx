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
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <Legend color="bg-primary" label="입고" />
            <Legend color="bg-primary/50" label="출고" />
            <Legend color="bg-primary/20" label="조정" />
          </div>
          <span className="text-muted-foreground/70">조정·입출고 건수</span>
        </div>

        <div className="mt-3 flex h-40 items-end justify-between gap-2">
          {data.map((d) => {
            const h = (n: number) => `${(n / max) * 100}%`;
            return (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                {/* 그라데이션 + 그림자로 입체감 (2D 밋밋함 보완) */}
                <div className="flex h-36 w-full flex-col-reverse overflow-hidden rounded-lg shadow-sm ring-1 ring-black/5">
                  <div
                    className="w-full bg-gradient-to-t from-primary to-primary/70"
                    style={{ height: h(d.inbound) }}
                  />
                  <div
                    className="w-full bg-gradient-to-t from-primary/55 to-primary/35"
                    style={{ height: h(d.outbound) }}
                  />
                  <div
                    className="w-full bg-gradient-to-t from-primary/25 to-primary/10"
                    style={{ height: h(d.adjust) }}
                  />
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
