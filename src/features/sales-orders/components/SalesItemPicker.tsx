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

import { type ItemOption, useItemCategories, useItemSearch } from "../api/itemSearch";

interface SalesItemPickerProps {
  value: ItemOption | null;
  onSelect: (item: ItemOption) => void;
  onClear: () => void;
}

// 부품 선택 Combobox. 상단 카테고리 칩으로 둘러보기, 입력으로 서버 검색.
// 재고는 여기서 다루지 않고, 선택 후 호출 측이 Sales 폼 BFF로 받는다.
export function SalesItemPicker({ value, onSelect, onClear }: SalesItemPickerProps) {
  const [category, setCategory] = useState("");
  const [rawInput, setRawInput] = useState("");
  const [search, setSearch] = useState("");

  // 입력 디바운스 — 서버 검색 호출 빈도를 줄인다
  useEffect(() => {
    const t = setTimeout(() => setSearch(rawInput.trim()), 250);
    return () => clearTimeout(t);
  }, [rawInput]);

  const { data: categories = [] } = useItemCategories();
  const { data: items = [], isFetching } = useItemSearch(category, search);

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
      <ComboboxInput placeholder="부품 검색" showClear />
      <ComboboxContent>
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
              : "카테고리를 고르거나 부품을 검색하세요"}
        </ComboboxEmpty>
        <ComboboxList>
          {(item: ItemOption) => (
            <ComboboxItem key={item.id} value={item}>
              <div className="flex flex-col">
                <span>{item.name}</span>
                <span className="text-xs text-muted-foreground">
                  {item.sku} · {item.category}
                </span>
              </div>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
