import { RotateCcw } from "lucide-react";

import { FilterBar } from "@/components/common/FilterBar";
import { SearchInput } from "@/components/common/SearchInput";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { SORT_LABEL, type UserFilterValue, type UserSort } from "../filters";
import { USER_STATUS_LABEL } from "../schemas/user";

interface Props {
  value: UserFilterValue;
  /** 소속(tenancyCode) 드롭다운 옵션. 목록 데이터에서 동적으로 추출해 주입한다. */
  tenancyOptions: string[];
  onChange: (next: UserFilterValue) => void;
  onReset: () => void;
}

export function UserFilters({ value, tenancyOptions, onChange, onReset }: Props) {
  return (
    <FilterBar>
      <SearchInput
        placeholder="이름 또는 사번"
        value={value.keyword}
        onChange={(keyword) => onChange({ ...value, keyword })}
        className="w-56"
      />
      <Select
        value={value.role}
        onValueChange={(v) => onChange({ ...value, role: v as UserFilterValue["role"] })}
      >
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Role: 전체</SelectItem>
          <SelectItem value="ADMIN">ADMIN</SelectItem>
          <SelectItem value="HQ_MANAGER">HQ_MANAGER</SelectItem>
          <SelectItem value="HQ_STAFF">HQ_STAFF</SelectItem>
          <SelectItem value="BRANCH_MANAGER">BRANCH_MANAGER</SelectItem>
          <SelectItem value="BRANCH_STAFF">BRANCH_STAFF</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={value.tenancy}
        onValueChange={(v) => onChange({ ...value, tenancy: v ?? "ALL" })}
      >
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">소속: 전체</SelectItem>
          {tenancyOptions.map((t) => (
            <SelectItem key={t} value={t}>
              {t}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={value.status}
        onValueChange={(v) => onChange({ ...value, status: v as UserFilterValue["status"] })}
      >
        <SelectTrigger className="w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">상태: 전체</SelectItem>
          <SelectItem value="ACTIVE">{USER_STATUS_LABEL.ACTIVE}</SelectItem>
          <SelectItem value="PENDING">{USER_STATUS_LABEL.PENDING}</SelectItem>
          <SelectItem value="SUSPENDED">{USER_STATUS_LABEL.SUSPENDED}</SelectItem>
        </SelectContent>
      </Select>
      <Select value={value.sort} onValueChange={(v) => onChange({ ...value, sort: v as UserSort })}>
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(SORT_LABEL) as UserSort[]).map((s) => (
            <SelectItem key={s} value={s}>
              정렬: {SORT_LABEL[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button variant="outline" onClick={onReset} className="ml-auto gap-1.5">
        <RotateCcw className="size-4" />
        초기화
      </Button>
    </FilterBar>
  );
}
