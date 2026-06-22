import { RotateCcw } from "lucide-react";

import { FilterBar } from "@/components/common/FilterBar";
import { SearchInput } from "@/components/common/SearchInput";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useWarehouseOptions } from "../api/warehouses";
import type { MovementType } from "../schemas/movement";
import { MOVEMENT_TYPE_LABEL } from "../schemas/movement";

export interface MovementFilterValue {
  sku: string; // report condition.sku는 정확매칭 (docs D3)
  warehouseId?: number;
  type?: MovementType;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

const TYPE_OPTIONS: MovementType[] = [
  "INBOUND",
  "OUTBOUND",
  "ADJUST",
  "BRANCH_INBOUND",
  "CONSUME",
  "OPENING",
];

interface Props {
  value: MovementFilterValue;
  onChange: (next: MovementFilterValue) => void;
  onReset: () => void;
}

export function MovementFilters({ value, onChange, onReset }: Props) {
  const { data: warehouses } = useWarehouseOptions();

  return (
    <FilterBar>
      <SearchInput
        placeholder="부품 코드(정확히)"
        value={value.sku}
        onChange={(sku) => onChange({ ...value, sku })}
        className="w-48"
      />
      <Select
        value={value.warehouseId === undefined ? "ALL" : String(value.warehouseId)}
        onValueChange={(v) =>
          onChange({ ...value, warehouseId: v === "ALL" ? undefined : Number(v) })
        }
      >
        <SelectTrigger className="w-36">
          <SelectValue>
            {(v: string) =>
              v === "ALL"
                ? "창고: 전체"
                : (warehouses?.find((w) => String(w.id) === v)?.name ?? "창고")
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">창고: 전체</SelectItem>
          {warehouses?.map((w) => (
            <SelectItem key={w.id} value={String(w.id)}>
              {w.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={value.type ?? "ALL"}
        onValueChange={(v) =>
          onChange({ ...value, type: v === "ALL" ? undefined : (v as MovementType) })
        }
      >
        <SelectTrigger className="w-36">
          <SelectValue>
            {(v: string) => (v === "ALL" ? "유형: 전체" : MOVEMENT_TYPE_LABEL[v as MovementType])}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">유형: 전체</SelectItem>
          {TYPE_OPTIONS.map((t) => (
            <SelectItem key={t} value={t}>
              {MOVEMENT_TYPE_LABEL[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="date"
        value={value.from}
        onChange={(e) => onChange({ ...value, from: e.target.value })}
        className="w-40"
        aria-label="시작일"
      />
      <span className="text-muted-foreground">~</span>
      <Input
        type="date"
        value={value.to}
        onChange={(e) => onChange({ ...value, to: e.target.value })}
        className="w-40"
        aria-label="종료일"
      />
      <button
        type="button"
        onClick={onReset}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <RotateCcw className="size-4" />
        초기화
      </button>
    </FilterBar>
  );
}
