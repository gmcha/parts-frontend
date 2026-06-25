import { useEffect, useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWarehouses } from "@/features/inventory/api/warehouses";

export interface ScopeWarehouse {
  id: number;
  code: string;
  name: string;
  type: "HQ" | "DEALER";
}

export interface AdminScope {
  tab: "HQ" | "DEALER";
  warehouse: ScopeWarehouse | undefined;
}

/**
 * 관리자 전용 본사/지점 스코프 탭 + 창고 드롭다운.
 * 본사·지점 두 탭 모두 해당 유형 창고(HQ/DEALER) 드롭다운을 띄운다.
 * 선택 상태({tab, warehouse})를 onChange로 올린다. 창고코드 == tenancyCode.
 */
export function AdminWarehouseTabs({ onChange }: { onChange: (scope: AdminScope) => void }) {
  const [tab, setTab] = useState<"HQ" | "DEALER">("HQ");
  const [code, setCode] = useState<string>();
  const { data, isLoading, isError } = useWarehouses();

  const list = (data ?? []).filter((w) => w.active && w.type === tab) as ScopeWarehouse[];
  const selected = list.find((w) => w.code === code) ?? list[0];

  useEffect(() => {
    onChange({ tab, warehouse: selected });
  }, [tab, selected, onChange]);

  return (
    <div className="flex items-center gap-3 border-b border-zinc-300 dark:border-zinc-700">
      <div className="flex gap-1">
        {(["HQ", "DEALER"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setCode(undefined);
            }}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-bold transition ${
              tab === t
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t === "HQ" ? "본사" : "지점"}
          </button>
        ))}
      </div>

      <Select
        value={selected?.code ?? ""}
        onValueChange={(v) => v && setCode(v)}
        disabled={list.length === 0}
      >
        <SelectTrigger className="mb-1 w-48">
          <SelectValue>
            {(v: string) =>
              list.find((w) => w.code === v)?.name ??
              (isLoading ? "불러오는 중…" : isError ? "로드 실패" : "창고 없음")
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {list.map((w) => (
            <SelectItem key={w.code} value={w.code}>
              {w.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
