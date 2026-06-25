import type { ReactNode } from "react";

/**
 * 큰 화면용 폼 섹션 레이아웃 — 좌측 제목·설명 / 우측 입력 필드 2열 분할.
 * 좁은 중앙 카드 대신 가로폭을 활용하되 필드는 우측 영역에만 두어 과하게 넓어지지 않게 한다.
 * 여러 섹션을 쌓으면 사이에 구분선이 생긴다(첫 섹션은 상단선 없음).
 */
export function FormSection({
  title,
  description,
  children,
  /** 우측 필드 영역 클래스 오버라이드 (기본: 2열 그리드). */
  fieldsClassName = "grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  fieldsClassName?: string;
}) {
  return (
    <div className="grid gap-x-12 gap-y-6 border-t border-zinc-200 py-8 first:border-t-0 first:pt-0 lg:grid-cols-[16rem_1fr] dark:border-zinc-800">
      <div>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {description && (
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      <div className={fieldsClassName}>{children}</div>
    </div>
  );
}
