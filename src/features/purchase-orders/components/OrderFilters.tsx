import { Search } from "lucide-react";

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
}

export function OrderFilters({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      <div className="relative w-72">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="PO 번호 또는 공급사명"
          value={value.keyword}
          onChange={(e) => onChange({ ...value, keyword: e.target.value })}
          className="pl-9"
        />
      </div>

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
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ORDERED_DESC">발주일 최신순</SelectItem>
            <SelectItem value="ORDERED_ASC">발주일 오래된순</SelectItem>
            <SelectItem value="AMOUNT_DESC">금액 높은순</SelectItem>
            <SelectItem value="AMOUNT_ASC">금액 낮은순</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
