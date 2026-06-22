import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** 래퍼 너비 등 (기본 w-64). */
  className?: string;
}

/** Search 아이콘이 붙은 공통 검색 입력. 리스트 필터 바 전반에서 동일한 룩 사용. */
export function SearchInput({ value, onChange, placeholder, className }: Props) {
  return (
    <div className={cn("relative", className ?? "w-64")}>
      <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9"
      />
    </div>
  );
}
