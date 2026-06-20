import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { SALES_ORDER_STATUS_LABEL, type SalesOrderStatus } from "../schemas/salesOrder";

// 필터로 노출할 상태 (APPROVED는 제거 예정이라 제외)
const FILTER_STATUSES: SalesOrderStatus[] = [
  "DRAFT",
  "REQUESTED",
  "SHIPPED",
  "DELIVERED",
  "REJECTED",
  "CANCELED",
];

export interface SalesOrderFilterValue {
  keyword: string;
  status: SalesOrderStatus | "ALL";
  branchCode: string; // "" = 전체 (본사 전용 필터)
  startDate: string;
  endDate: string;
}

export interface BranchOption {
  code: string;
  name: string;
}

interface Props {
  value: SalesOrderFilterValue;
  onChange: (next: SalesOrderFilterValue) => void;
  keywordPlaceholder?: string;
  branches?: BranchOption[]; // 주어지면 본사용 지점 필터를 노출
}

// 정렬 없음. 각 칸을 바꾸면 호출 측 쿼리(queryKey)가 바뀌어 자동 재조회된다.
export function SalesOrderFilters({ value, onChange, keywordPlaceholder, branches }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      <div className="relative w-72">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={keywordPlaceholder ?? "요청번호 또는 부품명·코드"}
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
          {FILTER_STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              {SALES_ORDER_STATUS_LABEL[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {branches && (
        <Select
          value={value.branchCode || "ALL"}
          onValueChange={(v) => onChange({ ...value, branchCode: v && v !== "ALL" ? v : "" })}
        >
          <SelectTrigger className="w-44">
            <SelectValue>
              {(v: string | null) =>
                !v || v === "ALL"
                  ? "지점: 전체"
                  : (branches.find((b) => b.code === v)?.name ?? v ?? "")
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">지점: 전체</SelectItem>
            {branches.map((b) => (
              <SelectItem key={b.code} value={b.code}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <div className="flex items-center gap-2">
        <Input
          type="date"
          value={value.startDate}
          max={value.endDate || undefined}
          onChange={(e) => onChange({ ...value, startDate: e.target.value })}
          className="w-40"
        />
        <span className="text-muted-foreground">~</span>
        <Input
          type="date"
          value={value.endDate}
          min={value.startDate || undefined}
          onChange={(e) => onChange({ ...value, endDate: e.target.value })}
          className="w-40"
        />
      </div>
    </div>
  );
}
