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

import type { StockSort } from "../api/stocks";
import { useWarehouseOptions } from "../api/warehouses";
import type { StockStatus } from "../schemas/stock";
import { STOCK_STATUS_LABEL } from "../schemas/stock";

export interface StockFilterValue {
  keyword: string;
  warehouseId?: number;
  status: StockStatus | "ALL";
  sort: StockSort;
}

const STATUS_LABEL: Record<StockFilterValue["status"], string> = {
  ALL: "재고 상태: 전체",
  ...STOCK_STATUS_LABEL,
};

const SORT_LABEL: Record<StockSort, string> = {
  itemName: "부품명순",
  currentStock: "현재고 적은순",
  safetyStock: "안전재고 많은순",
};

interface Props {
  value: StockFilterValue;
  onChange: (next: StockFilterValue) => void;
  onReset: () => void;
  hideWarehouse?: boolean; // 관리자: 창고는 본사/지점 탭에서 고르므로 자체 드롭다운 숨김
  lockWarehouse?: boolean; // 지점: 자기 창고로 고정(변경 불가)
}

export function StockFilters({ value, onChange, onReset, hideWarehouse, lockWarehouse }: Props) {
  const { data: warehouses } = useWarehouseOptions();
  const isDirty =
    value.keyword !== "" ||
    value.warehouseId !== undefined ||
    value.status !== "ALL" ||
    value.sort !== "itemName";

  return (
    <FilterBar>
      <SearchInput
        placeholder="부품명 또는 코드"
        value={value.keyword}
        onChange={(keyword) => onChange({ ...value, keyword })}
        className="w-64"
      />
      {!hideWarehouse && (
        <Select
          value={value.warehouseId === undefined ? "ALL" : String(value.warehouseId)}
          onValueChange={(v) =>
            onChange({ ...value, warehouseId: v === "ALL" ? undefined : Number(v) })
          }
          disabled={lockWarehouse}
        >
          <SelectTrigger className="w-40">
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
      )}
      <Select
        value={value.status}
        onValueChange={(v) => onChange({ ...value, status: v as StockFilterValue["status"] })}
      >
        <SelectTrigger className="w-40">
          <SelectValue>{(v: StockFilterValue["status"]) => STATUS_LABEL[v]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">{STATUS_LABEL.ALL}</SelectItem>
          <SelectItem value="NORMAL">{STATUS_LABEL.NORMAL}</SelectItem>
          <SelectItem value="SHORTAGE">{STATUS_LABEL.SHORTAGE}</SelectItem>
          <SelectItem value="NONE">{STATUS_LABEL.NONE}</SelectItem>
        </SelectContent>
      </Select>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">정렬</span>
        <Select
          value={value.sort}
          onValueChange={(v) => onChange({ ...value, sort: v as StockSort })}
        >
          <SelectTrigger className="w-40">
            <SelectValue>{(v: StockSort) => SORT_LABEL[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="itemName">{SORT_LABEL.itemName}</SelectItem>
            <SelectItem value="currentStock">{SORT_LABEL.currentStock}</SelectItem>
            <SelectItem value="safetyStock">{SORT_LABEL.safetyStock}</SelectItem>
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
