import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** 리스트 화면 상단 필터 바 공통 셸. 검색/셀렉트/초기화 등을 children으로 배치. */
export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-lg border border-border/40 bg-card/50 p-4",
        className,
      )}
    >
      {children}
    </div>
  );
}
