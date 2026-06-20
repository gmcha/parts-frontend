import { useEffect, useState } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

import { type ItemStockOption, useItemStockOptions } from "../api/itemStock";

interface ItemStockPickerProps {
  value: ItemStockOption | null;
  onSelect: (item: ItemStockOption) => void;
  onClear: () => void;
}

// 단일 Combobox로 부품 선택. 입력으로 서버 검색(현재고/안전재고 포함 옵션).
export function ItemStockPicker({ value, onSelect, onClear }: ItemStockPickerProps) {
  const [rawInput, setRawInput] = useState("");
  const [search, setSearch] = useState("");

  // 입력 디바운스 — 서버 검색 호출 빈도를 줄인다
  useEffect(() => {
    const t = setTimeout(() => setSearch(rawInput.trim()), 250);
    return () => clearTimeout(t);
  }, [rawInput]);

  const { data: items = [], isFetching } = useItemStockOptions(search);

  return (
    <Combobox
      items={items}
      value={value}
      onValueChange={(item: ItemStockOption | null) => (item ? onSelect(item) : onClear())}
      itemToStringLabel={(item: ItemStockOption) => item?.name ?? ""}
      filter={null}
      onInputValueChange={setRawInput}
    >
      <ComboboxInput placeholder="부품 검색" showClear />
      <ComboboxContent>
        <ComboboxEmpty>{isFetching ? "불러오는 중…" : "결과 없음"}</ComboboxEmpty>
        <ComboboxList>
          {(item: ItemStockOption) => (
            <ComboboxItem key={item.id} value={item}>
              <div className="flex flex-col">
                <span>{item.name}</span>
                <span className="text-xs text-muted-foreground">
                  {item.code} · {item.category} · 현재고 {item.currentStock}
                  {item.unit}
                </span>
              </div>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
