import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

import type { DailyActivity } from "../api/dashboard";

interface Props {
  data: DailyActivity[];
  total: { inbound: number; outbound: number; adjust: number; total: number };
  blurred?: boolean;
  /** 막대 클릭 시 그 날짜(YYYY-MM-DD)로 콜백 — 지점 관리 일자 필터로 이동(매니저/관리자만). */
  onSelectDate?: (date: string) => void;
  /** 주어지면 카드 하단에 그 경로로 가는 '지점 관리' 링크를 렌더(매니저/관리자만). */
  seeAllTo?: string;
}

// YYYY-MM-DD → M/D (툴팁 헤더용). 빈 값(스켈레톤)은 그대로.
const fmtMD = (iso: string) => {
  const [, m, d] = iso.split("-");
  return m && d ? `${Number(m)}/${Number(d)}` : iso;
};

/**
 * 최근 7일 입고/출고/조정 누적 막대 (CSS 기반, 차트 라이브러리 없이).
 * 막대(칸)에 호버하면 그날 항목별 건수·합계를 툴팁으로 띄운다.
 */
export function ActivityBars({ data, total, blurred, onSelectDate, seeAllTo }: Props) {
  const max = Math.max(...data.map((d) => d.inbound + d.outbound + d.adjust), 1);

  return (
    <div className="rounded-lg border border-border p-5">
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

        {/* 각 칸은 전체 높이의 호버 영역을 갖고(빈 날도 호버 가능), 막대는 합계 높이만큼만 그린다.
            호버 시 막대 상단 바로 위에 항목별 건수 툴팁을 띄운다. */}
        <div className="mt-3 flex h-40 items-end justify-between gap-2">
          {data.map((d) => {
            const sum = d.inbound + d.outbound + d.adjust;
            // 세그먼트는 박스 안에서 제 비율만큼. 박스 높이 = 그날 합계 / 전체 최댓값.
            const seg = (n: number) => (sum > 0 ? `${(n / sum) * 100}%` : "0%");
            const barPct = `${(sum / max) * 100}%`;
            const inner = (
              <>
                {/* 툴팁 — 막대 상단 위, 가운데 정렬 */}
                <div
                  className="pointer-events-none absolute left-1/2 z-20 mb-1.5 hidden w-max -translate-x-1/2 rounded-md border border-border bg-card px-3 py-2 text-left shadow-lg group-hover:block"
                  style={{ bottom: barPct }}
                >
                  <p className="mb-1 text-xs font-semibold">{fmtMD(d.date)}</p>
                  <TipRow color="bg-primary" label="입고" value={d.inbound} />
                  <TipRow color="bg-primary/50" label="출고" value={d.outbound} />
                  <TipRow color="bg-primary/20" label="조정" value={d.adjust} />
                  <div className="mt-1 flex items-center justify-between gap-6 border-t pt-1 text-xs">
                    <span className="text-muted-foreground">합계</span>
                    <span className="font-bold tabular-nums">{sum.toLocaleString()}건</span>
                  </div>
                </div>

                {/* 막대 */}
                <div
                  className="flex w-full flex-col-reverse overflow-hidden rounded-t-lg shadow-sm ring-1 ring-black/5 transition group-hover:ring-primary/40"
                  style={{ height: barPct }}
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
              </>
            );
            const colClass = "group relative flex h-full flex-1 items-end";
            return onSelectDate ? (
              <button
                key={d.day}
                type="button"
                onClick={() => onSelectDate(d.date)}
                title={`${fmtMD(d.date)} 작업 보기`}
                className={`${colClass} cursor-pointer`}
              >
                {inner}
              </button>
            ) : (
              <div key={d.day} className={colClass}>
                {inner}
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

      {seeAllTo && (
        <Link
          to={seeAllTo}
          className="mt-4 flex items-center justify-center gap-1 border-t border-border pt-3 text-sm font-medium text-primary transition-colors hover:underline"
        >
          지점 관리에서 보기
          <ChevronRight className="size-4" />
        </Link>
      )}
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

// 툴팁 한 줄 — 색 점 + 항목명 + 건수.
function TipRow({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-6 text-xs">
      <span className="flex items-center gap-1.5">
        <span className={`size-2 rounded-sm ${color}`} />
        <span className="text-muted-foreground">{label}</span>
      </span>
      <span className="font-medium tabular-nums">{value.toLocaleString()}건</span>
    </div>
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
