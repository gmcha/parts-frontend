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

import type { OrderSort } from "../api/orders";
import { ORDER_STATUS_LABEL, type OrderStatus, orderStatusSchema } from "../schemas/order";

const SORT_LABEL: Record<OrderSort, string> = {
  updatedAt: "최근 수정순",
  orderedAt: "최근 발주순",
  createdAt: "최근 생성순",
};

export interface OrderFilterValue {
  keyword: string;
  status: OrderStatus | "ALL";
  fromDate: string;
  toDate: string;
  sort: OrderSort;
}

interface Props {
  value: OrderFilterValue;
  onChange: (next: OrderFilterValue) => void;
  onReset: () => void;
}

export function OrderFilters({ value, onChange, onReset }: Props) {
  const isDirty =
    value.keyword !== "" || value.status !== "ALL" || value.fromDate !== "" || value.toDate !== "";

  return (
    <FilterBar>
      <SearchInput
        placeholder="PO 번호 또는 공급사명"
        value={value.keyword}
        onChange={(keyword) => onChange({ ...value, keyword })}
        className="w-72"
      />

      <Select
        value={value.status}
        onValueChange={(v) => onChange({ ...value, status: v as OrderFilterValue["status"] })}
      >
        <SelectTrigger className="w-40">
          <SelectValue>
            {(v: OrderFilterValue["status"]) =>
              v === "ALL" ? "상태: 전체" : ORDER_STATUS_LABEL[v]
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">상태: 전체</SelectItem>
          {orderStatusSchema.options.map((status) => (
            <SelectItem key={status} value={status}>
              {ORDER_STATUS_LABEL[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex items-center gap-2">
        <Input
          type="date"
          value={value.fromDate}
          onChange={(e) => onChange({ ...value, fromDate: e.target.value })}
          className="w-40"
        />
        <span className="text-muted-foreground">~</span>
        <Input
          type="date"
          value={value.toDate}
          onChange={(e) => onChange({ ...value, toDate: e.target.value })}
          className="w-40"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="text-sm text-muted-foreground">정렬</span>
        <Select
          value={value.sort}
          onValueChange={(v) => onChange({ ...value, sort: v as OrderSort })}
        >
          <SelectTrigger className="w-44">
            <SelectValue>{(v: OrderSort) => SORT_LABEL[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABEL) as OrderSort[]).map((s) => (
              <SelectItem key={s} value={s}>
                {SORT_LABEL[s]}
              </SelectItem>
            ))}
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
      </div>
    </FilterBar>
  );
}
