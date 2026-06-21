import { Button } from "@/components/ui/button";

interface Props {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/**
 * 페이지네이션. 현재 페이지 주변 ±1 + 첫/마지막 페이지만 노출하고 사이는 …으로 접는다.
 * 리스트 화면 전반에서 재사용.
 */
export function Pagination({ page, totalPages, onChange }: Props) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );

  return (
    <div className="flex items-center justify-center gap-1 px-4 py-4">
      <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        이전
      </Button>
      {pages.map((p, idx) => (
        <span key={p} className="flex items-center">
          {idx > 0 && p - pages[idx - 1] > 1 && (
            <span className="px-1 text-muted-foreground">…</span>
          )}
          <Button
            variant={p === page ? "default" : "ghost"}
            size="sm"
            className="min-w-9"
            onClick={() => onChange(p)}
          >
            {p}
          </Button>
        </span>
      ))}
      <Button
        variant="ghost"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        다음
      </Button>
    </div>
  );
}
