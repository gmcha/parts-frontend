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

import type { WarehouseType } from "../schemas/warehouse";

export interface WarehouseFilterValue {
  keyword: string;
  type: WarehouseType | "ALL";
  status: "ALL" | "ACTIVE" | "INACTIVE";
}

const TYPE_LABEL: Record<WarehouseFilterValue["type"], string> = {
  ALL: "유형: 전체",
  HQ: "HQ",
  DEALER: "DEALER",
};

const STATUS_LABEL: Record<WarehouseFilterValue["status"], string> = {
  ALL: "상태: 전체",
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
};

interface Props {
  value: WarehouseFilterValue;
  onChange: (next: WarehouseFilterValue) => void;
  onReset: () => void;
}

export function WarehouseFilters({ value, onChange, onReset }: Props) {
  const isDirty = value.keyword !== "" || value.type !== "ALL" || value.status !== "ALL";

  return (
    <FilterBar>
      <SearchInput
        placeholder="창고명 또는 코드"
        value={value.keyword}
        onChange={(keyword) => onChange({ ...value, keyword })}
        className="w-72"
      />
      <Select
        value={value.type}
        onValueChange={(v) => onChange({ ...value, type: v as WarehouseFilterValue["type"] })}
      >
        <SelectTrigger className="w-36">
          <SelectValue>{(v: WarehouseFilterValue["type"]) => TYPE_LABEL[v]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">{TYPE_LABEL.ALL}</SelectItem>
          <SelectItem value="HQ">{TYPE_LABEL.HQ}</SelectItem>
          <SelectItem value="DEALER">{TYPE_LABEL.DEALER}</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={value.status}
        onValueChange={(v) => onChange({ ...value, status: v as WarehouseFilterValue["status"] })}
      >
        <SelectTrigger className="w-36">
          <SelectValue>{(v: WarehouseFilterValue["status"]) => STATUS_LABEL[v]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">{STATUS_LABEL.ALL}</SelectItem>
          <SelectItem value="ACTIVE">{STATUS_LABEL.ACTIVE}</SelectItem>
          <SelectItem value="INACTIVE">{STATUS_LABEL.INACTIVE}</SelectItem>
        </SelectContent>
      </Select>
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
