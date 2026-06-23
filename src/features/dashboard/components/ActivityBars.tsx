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

        {/* 막대: 빈 트랙 박스 없이, 막대 자체를 데이터 합계 높이만큼만 그린다. */}
        <div className="mt-3 flex h-40 items-end justify-between gap-2">
          {data.map((d) => {
            const sum = d.inbound + d.outbound + d.adjust;
            // 박스 높이 = 그날 합계 / 전체 최댓값. 세그먼트는 박스 안에서 제 비율만큼.
            const seg = (n: number) => (sum > 0 ? `${(n / sum) * 100}%` : "0%");
            return (
              <div
                key={d.day}
                className="flex w-full flex-1 flex-col-reverse overflow-hidden rounded-t-lg shadow-sm ring-1 ring-black/5"
                style={{ height: `${(sum / max) * 100}%` }}
              >
                <div
                  className="w-full bg-gradient-to-t from-primary to-primary/70"
                  style={{ height: seg(d.inbound) }}
                />
                <div
                  className="w-full bg-gradient-to-t from-primary/55 to-primary/35"
                  style={{ height: seg(d.outbound) }}
                />
                <div
                  className="w-full bg-gradient-to-t from-primary/25 to-primary/10"
                  style={{ height: seg(d.adjust) }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex justify-between gap-2 text-xs text-muted-foreground">
          {data.map((d) => (
            <span key={d.day} className="flex-1 text-center">
              {d.day}
            </span>
          ))}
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
