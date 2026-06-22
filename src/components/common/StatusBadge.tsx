import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface StatusBadgeProps {
  /** 표시 라벨 (보통 상태 코드 또는 한글 라벨). */
  label: ReactNode;
  /** 텍스트 색 유틸 클래스 (예: "text-emerald-700"). */
  text: string;
  /** 배경 색 유틸 클래스 (예: "bg-emerald-50"). */
  bg: string;
  /** 점 색 클래스. 주면 pill(rounded-full) 스타일. */
  dot?: string;
  /** lucide 아이콘. 주면 tag(rounded-md) 스타일. */
  icon?: LucideIcon;
}

/**
 * 상태 배지 공통 렌더. 도메인은 상태→config(색/점·아이콘/라벨)만 주입한다.
 * - dot 지정 → pill(rounded-full) 룩 (User/Vendor/Item 계열)
 * - icon 지정 → tag(rounded-md) 룩 (Order/Sales 계열)
 * (dot vs icon 시각 통일은 추후 논의 — 지금은 양쪽 룩 모두 보존)
 */
export function StatusBadge({ label, text, bg, dot, icon: Icon }: StatusBadgeProps) {
  const pill = !!dot;
  return (
    <span
      className={`inline-flex items-center text-xs font-medium ${bg} ${text} ${
        pill ? "gap-1.5 rounded-full px-2.5 py-0.5" : "gap-1 rounded-md px-2 py-0.5"
      }`}
    >
      {dot && <span className={`size-1.5 rounded-full ${dot}`} />}
      {Icon && <Icon className="size-3" />}
      {label}
    </span>
  );
}
