import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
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

interface Props {
  value: VendorFilterValue;
  onChange: (next: VendorFilterValue) => void;
}

export function VendorFilters({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      <div className="relative w-72">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="공급사명 또는 공급사 코드"
          value={value.keyword}
          onChange={(e) => onChange({ ...value, keyword: e.target.value })}
          className="pl-9"
        />
      </div>
      <Select
        value={value.status}
        onValueChange={(v) => onChange({ ...value, status: v as VendorFilterValue["status"] })}
      >
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">상태: 전체</SelectItem>
          <SelectItem value="ACTIVE">ACTIVE</SelectItem>
          <SelectItem value="INACTIVE">INACTIVE</SelectItem>
        </SelectContent>
      </Select>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">정렬</span>
        <Select
          value={value.sort}
          onValueChange={(v) => onChange({ ...value, sort: v as VendorSort })}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recentTrade">최근 거래순</SelectItem>
            <SelectItem value="code">공급사 코드순</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
