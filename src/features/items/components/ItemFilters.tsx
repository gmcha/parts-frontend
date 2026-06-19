import { RotateCcw, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { ItemSort } from "../api/items";
import type { ItemCategory, ItemStatus } from "../schemas/item";
import { ITEM_CATEGORIES } from "../schemas/item";

export interface ItemFilterValue {
  keyword: string;
  category: ItemCategory | "ALL";
  status: ItemStatus | "ALL";
  sort: ItemSort;
}

const STATUS_LABEL: Record<ItemFilterValue["status"], string> = {
  ALL: "전체",
  ACTIVE: "활성",
  INACTIVE: "비활성",
};

const SORT_LABEL: Record<ItemSort, string> = {
  recentCreated: "최근 등록 순",
  recentUpdated: "최근 수정 순",
  code: "부품코드 순",
};

interface Props {
  value: ItemFilterValue;
  onChange: (next: ItemFilterValue) => void;
  onReset: () => void;
}

export function ItemFilters({ value, onChange, onReset }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      <div className="relative min-w-64 flex-1">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="부품명 또는 코드"
          value={value.keyword}
          onChange={(e) => onChange({ ...value, keyword: e.target.value })}
          className="pl-9"
        />
      </div>

      <Select
        value={value.category}
        onValueChange={(v) => onChange({ ...value, category: v as ItemFilterValue["category"] })}
      >
        <SelectTrigger className="w-48">
          <SelectValue>
            {(v: ItemFilterValue["category"]) => `카테고리: ${v === "ALL" ? "전체" : v}`}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">전체</SelectItem>
          {ITEM_CATEGORIES.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={value.status}
        onValueChange={(v) => onChange({ ...value, status: v as ItemFilterValue["status"] })}
      >
        <SelectTrigger className="w-36">
          <SelectValue>{(v: ItemFilterValue["status"]) => `상태: ${STATUS_LABEL[v]}`}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">{STATUS_LABEL.ALL}</SelectItem>
          <SelectItem value="ACTIVE">{STATUS_LABEL.ACTIVE}</SelectItem>
          <SelectItem value="INACTIVE">{STATUS_LABEL.INACTIVE}</SelectItem>
        </SelectContent>
      </Select>

      <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={onReset}>
        <RotateCcw className="size-4" />
        초기화
      </Button>

      <div className="ml-auto flex items-center gap-2">
        <span className="text-sm text-muted-foreground">정렬</span>
        <Select
          value={value.sort}
          onValueChange={(v) => onChange({ ...value, sort: v as ItemSort })}
        >
          <SelectTrigger className="w-40">
            <SelectValue>{(v: ItemSort) => SORT_LABEL[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recentCreated">{SORT_LABEL.recentCreated}</SelectItem>
            <SelectItem value="recentUpdated">{SORT_LABEL.recentUpdated}</SelectItem>
            <SelectItem value="code">{SORT_LABEL.code}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
