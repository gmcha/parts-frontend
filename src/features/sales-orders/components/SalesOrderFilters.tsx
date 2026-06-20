import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { SalesOrderSort } from "../api/salesOrders";
import {
  SALES_ORDER_STATUS_LABEL,
  type SalesOrderStatus,
  salesOrderStatusSchema,
} from "../schemas/salesOrder";

const SORT_LABEL: Record<SalesOrderSort, string> = {
  requestedAtDesc: "요청일 ↓ (최신)",
  requestedAtAsc: "요청일 ↑ (오래된)",
};

export interface SalesOrderFilterValue {
  keyword: string;
  status: SalesOrderStatus | "ALL";
  fromDate: string;
  toDate: string;
  sort: SalesOrderSort;
}

interface Props {
  value: SalesOrderFilterValue;
  onChange: (next: SalesOrderFilterValue) => void;
}

export function SalesOrderFilters({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      <div className="relative w-72">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="요청번호 또는 부품명·코드"
          value={value.keyword}
          onChange={(e) => onChange({ ...value, keyword: e.target.value })}
          className="pl-9"
        />
      </div>

      <Select
        value={value.status}
        onValueChange={(v) => onChange({ ...value, status: v as SalesOrderFilterValue["status"] })}
      >
        <SelectTrigger className="w-40">
          <SelectValue>
            {(v: SalesOrderFilterValue["status"]) =>
              v === "ALL" ? "상태: 전체" : SALES_ORDER_STATUS_LABEL[v]
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">상태: 전체</SelectItem>
          {salesOrderStatusSchema.options.map((status) => (
            <SelectItem key={status} value={status}>
              {SALES_ORDER_STATUS_LABEL[status]}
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
          onValueChange={(v) => onChange({ ...value, sort: v as SalesOrderSort })}
        >
          <SelectTrigger className="w-44">
            <SelectValue>{(v: SalesOrderSort) => SORT_LABEL[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABEL) as SalesOrderSort[]).map((s) => (
              <SelectItem key={s} value={s}>
                {SORT_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
