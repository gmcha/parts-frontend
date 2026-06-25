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
 * 관리자 전용 본사/지점 스코프 탭.
 * 본사 탭은 창고 선택 없이 전체를 본다(warehouse undefined).
 * 지점 탭만 DEALER 창고 드롭다운을 띄워 branchCode로 필터한다.
 * 선택 상태({tab, warehouse})를 onChange로 올린다. 창고코드 == tenancyCode.
 */
export function AdminWarehouseTabs({ onChange }: { onChange: (scope: AdminScope) => void }) {
  const [tab, setTab] = useState<"HQ" | "DEALER">("HQ");
  const [code, setCode] = useState<string>();
  const { data, isLoading, isError } = useWarehouses();

  const list = (data ?? []).filter((w) => w.active && w.type === tab) as ScopeWarehouse[];
  // 본사 탭은 창고 미선택(전체). 지점 탭만 드롭다운으로 창고를 고른다.
  const selected = tab === "DEALER" ? (list.find((w) => w.code === code) ?? list[0]) : undefined;

  useEffect(() => {
    onChange({ tab, warehouse: selected });
  }, [tab, selected, onChange]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 border-b border-zinc-300 dark:border-zinc-700">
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

      {tab === "DEALER" && (
        <Select
          value={selected?.code ?? ""}
          onValueChange={(v) => v && setCode(v)}
          disabled={list.length === 0}
        >
          <SelectTrigger className="w-48">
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
      )}
    </div>
  );
}
