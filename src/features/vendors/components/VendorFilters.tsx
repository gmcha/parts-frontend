import { RotateCcw } from "lucide-react";

import { FilterBar } from "@/components/common/FilterBar";
import { SearchInput } from "@/components/common/SearchInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { VendorSort } from "../api/vendors";
import type { VendorStatus } from "../schemas/vendor";

export interface VendorFilterValue {
  keyword: string;
  status: VendorStatus | "ALL";
  sort: VendorSort;
}

const STATUS_LABEL: Record<VendorFilterValue["status"], string> = {
  ALL: "상태: 전체",
  ACTIVE: "활성",
  INACTIVE: "비활성",
};

const SORT_LABEL: Record<VendorSort, string> = {
  recentTrade: "최근 거래순",
  code: "공급사 코드순",
};

interface Props {
  value: VendorFilterValue;
  onChange: (next: VendorFilterValue) => void;
  onReset: () => void;
}

export function VendorFilters({ value, onChange, onReset }: Props) {
  const isDirty = value.keyword !== "" || value.status !== "ALL";

  return (
    <FilterBar>
      <SearchInput
        placeholder="공급사명 또는 공급사 코드"
        value={value.keyword}
        onChange={(keyword) => onChange({ ...value, keyword })}
        className="w-72"
      />
      <Select
        value={value.status}
        onValueChange={(v) => onChange({ ...value, status: v as VendorFilterValue["status"] })}
      >
        <SelectTrigger className="w-40">
          <SelectValue>{(v: VendorFilterValue["status"]) => STATUS_LABEL[v]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">{STATUS_LABEL.ALL}</SelectItem>
          <SelectItem value="ACTIVE">{STATUS_LABEL.ACTIVE}</SelectItem>
          <SelectItem value="INACTIVE">{STATUS_LABEL.INACTIVE}</SelectItem>
        </SelectContent>
      </Select>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">정렬</span>
        <Select
          value={value.sort}
          onValueChange={(v) => onChange({ ...value, sort: v as VendorSort })}
        >
          <SelectTrigger className="w-44">
            <SelectValue>{(v: VendorSort) => SORT_LABEL[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recentTrade">{SORT_LABEL.recentTrade}</SelectItem>
            <SelectItem value="code">{SORT_LABEL.code}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <button
        type="button"
        onClick={onReset}
        disabled={!isDirty}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40"
      >
        <RotateCcw className="size-4" />
        초기화
      </button>
    </FilterBar>
  );
}
