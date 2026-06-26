import { useEffect, useRef, useState } from "react";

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

// 드롭다운 '전체(통합)' 선택값 sentinel. warehouse 없이 소속 전체를 본다는 뜻.
const ALL = "__ALL__";

/**
 * 관리자 전용 본사/지점 스코프 탭 + 창고 드롭다운.
 * 기본은 본사·지점 두 탭 모두 해당 유형 창고 드롭다운을 띄운다(창고코드 == tenancyCode).
 * - hideHqDropdown=true면 본사 탭만 드롭다운을 숨기고 전체(warehouse undefined)로 본다.
 *   (구매 요청 현황 본사 탭처럼 창고 선택이 무의미한 화면용.)
 * - allowAllOption=true면 드롭다운 맨 위에 '전체(통합)' 옵션을 넣고 기본 선택한다.
 *   전체면 warehouse undefined로 올려, 호출자가 tab으로 소속 통합(scope)을 조회한다. (재고 관리)
 * 선택 상태({tab, warehouse})를 onChange로 올린다.
 */
export function AdminWarehouseTabs({
  onChange,
  hideHqDropdown = false,
  allowAllOption = false,
  lockTab,
}: {
  onChange: (scope: AdminScope) => void;
  hideHqDropdown?: boolean;
  allowAllOption?: boolean;
  /** 지정 시 본사/지점 탭을 숨기고 그 유형으로 고정 — 본사 매니저(본사 창고 드롭다운만, 지점 불가)용. */
  lockTab?: "HQ" | "DEALER";
}) {
  const [tab, setTab] = useState<"HQ" | "DEALER">(lockTab ?? "HQ");
  const [code, setCode] = useState<string>();
  const { data, isLoading, isError } = useWarehouses();
  const rootRef = useRef<HTMLDivElement>(null);

  const list = (data ?? []).filter((w) => w.active && w.type === tab) as ScopeWarehouse[];
  // 본사 탭 드롭다운을 숨기는 경우만 무조건 전체.
  const hqAll = hideHqDropdown && tab === "HQ";
  // 미선택 기본: allowAllOption이면 '전체', 아니면 첫 창고.
  const effectiveCode = code ?? (allowAllOption ? ALL : undefined);
  const isAll = allowAllOption && effectiveCode === ALL;
  const selected =
    hqAll || isAll ? undefined : (list.find((w) => w.code === effectiveCode) ?? list[0]);

  useEffect(() => {
    onChange({ tab, warehouse: selected });
  }, [tab, selected, onChange]);

  return (
    <div ref={rootRef} className="flex flex-col gap-4">
      <div
        className={`flex gap-1 border-b border-zinc-300 dark:border-zinc-700 ${lockTab ? "hidden" : ""}`}
      >
        {(["HQ", "DEALER"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setCode(undefined);
              // 탭 영역을 화면 상단으로 올려 집계 카드·목록까지 한 번에 보이게.
              // rAF로 리렌더 커밋 후 실행 — 같은 프레임 레이아웃 변경에 smooth가 끊기는 것 방지.
              requestAnimationFrame(() =>
                rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
              );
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

      {!hqAll && (
        <Select
          value={isAll ? ALL : (selected?.code ?? "")}
          onValueChange={(v) => v && setCode(v)}
          disabled={!allowAllOption && list.length === 0}
        >
          <SelectTrigger className="w-48">
            <SelectValue>
              {(v: string) =>
                v === ALL
                  ? "전체"
                  : (list.find((w) => w.code === v)?.name ??
                    (isLoading ? "불러오는 중…" : isError ? "로드 실패" : "창고 없음"))
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {allowAllOption && <SelectItem value={ALL}>전체</SelectItem>}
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
