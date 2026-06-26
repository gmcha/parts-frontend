import { relativeKstDateLabel } from "@/lib/datetime";

/**
 * 작업 이력 목록의 날짜 구분 헤더 (YYYY-MM-DD + 오늘/어제 + N건).
 * 창고 상세 입출고 목록(MovementHistoryList)과 동일한 "날짜별 구분" 스타일.
 */
export function ActivityDateHeader({ date, count }: { date: string; count: number }) {
  const rel = relativeKstDateLabel(date);
  return (
    <div className="flex items-center gap-2 border-b border-border bg-muted/60 px-6 py-2">
      <span className="text-sm font-semibold text-foreground">{date}</span>
      {rel && <span className="text-xs text-muted-foreground">{rel}</span>}
      <span className="ml-1 rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
        {count}건
      </span>
    </div>
  );
}
