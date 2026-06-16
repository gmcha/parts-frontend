import { useEffect, useState } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { cn } from "@/lib/utils";

import { type ItemOption, useItemCategories, useItemsByCategory } from "../api/itemOptions";

interface ItemPickerProps {
  value: ItemOption | null;
  onSelect: (item: ItemOption) => void;
  onClear: () => void;
}

// 단일 Combobox로 품목 선택.
// 팝업 상단의 카테고리 칩으로 둘러보기(필터), 입력으로 서버 검색.
export function ItemPicker({ value, onSelect, onClear }: ItemPickerProps) {
  const [category, setCategory] = useState("");
  const [rawInput, setRawInput] = useState("");
  const [search, setSearch] = useState("");

  // 입력을 디바운스해서 서버 검색 호출 빈도를 줄인다
  useEffect(() => {
    const t = setTimeout(() => setSearch(rawInput.trim()), 250);
    return () => clearTimeout(t);
  }, [rawInput]);

  const { data: categories = [] } = useItemCategories();
  const { data: items = [], isFetching } = useItemsByCategory(category, search);

  // 칩 토글: 같은 카테고리 다시 누르면 해제(전체)
  const toggleCategory = (c: string) => setCategory((prev) => (prev === c ? "" : c));

  return (
    <Combobox
      items={items}
      value={value}
      onValueChange={(item: ItemOption | null) => (item ? onSelect(item) : onClear())}
      itemToStringLabel={(item: ItemOption) => item?.name ?? ""}
      filter={null}
      onInputValueChange={setRawInput}
    >
      <ComboboxInput placeholder="품목 검색" showClear />
      <ComboboxContent>
        {/* 카테고리 칩 — 둘러보기 필터 */}
        <div className="flex flex-wrap gap-1.5 border-b p-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => toggleCategory(c)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition-colors",
                category === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              {c}
            </button>
          ))}
        </div>

        <ComboboxEmpty>
          {isFetching
            ? "불러오는 중…"
            : category || search
              ? "결과 없음"
              : "카테고리를 고르거나 품목을 검색하세요"}
        </ComboboxEmpty>
        <ComboboxList>
          {(item: ItemOption) => (
            <ComboboxItem key={item.id} value={item}>
              <div className="flex flex-col">
                <span>{item.name}</span>
                <span className="text-xs text-muted-foreground">
                  {item.code} · {item.category} · ₩{item.unitPrice.toLocaleString("ko-KR")}
                </span>
              </div>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
