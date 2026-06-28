import { AlertTriangle, ChevronDown, Package, Search } from "lucide-react";
import { useEffect, useState } from "react";

import { Pagination } from "@/components/common/Pagination";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 6; // 리스트당 표시 개수

import { type ItemOption, useItemCategories, useItemsByCategory } from "../api/itemOptions";
import { type ShortageStock, useShortageStocks } from "../api/shortageStocks";

interface WarehouseOpt {
  id: string;
  label: string;
}

interface Props {
  warehouseId: number | undefined; // 선택된 필요 창고 (부족 재고 조회 기준)
  addedCodes: string[]; // 이미 담긴 partCode → 체크 표시
  onAddShortage: (item: ShortageStock) => void;
  onAddAllShortage: (items: ShortageStock[]) => void;
  onAddItem: (opt: ItemOption) => void;
  onRemove: (code: string) => void; // 체크 해제 시 발주서에서 제거
  // 필요 창고 선택 — 부족/품절 섹션에서 직접 고를 수 있게 한다.
  warehouses: WarehouseOpt[];
  warehouseValue: string;
  onWarehouseChange: (id: string) => void;
}

/**
 * 좌측 카탈로그 패널 — 두 개의 아코디언으로 발주 품목을 둘러보고 담는다.
 *  1) 부족/품절 재고: 선택한 필요 창고 기준 (안전재고 미만 + 품절)
 *  2) 전체 품목: 검색·카테고리로 탐색하는 활성 품목 카탈로그
 */
export function CatalogPanel({
  warehouseId,
  addedCodes,
  onAddShortage,
  onAddAllShortage,
  onAddItem,
  onRemove,
  warehouses,
  warehouseValue,
  onWarehouseChange,
}: Props) {
  // 둘 중 하나만 열림(배타). 열린 헤더 재클릭 시 닫힘.
  const [open, setOpen] = useState<"shortage" | "catalog" | null>("shortage");

  return (
    <div className="flex flex-col gap-4">
      <ShortageSection
        open={open === "shortage"}
        onToggle={() => setOpen((o) => (o === "shortage" ? null : "shortage"))}
        warehouseId={warehouseId}
        addedCodes={addedCodes}
        onAdd={onAddShortage}
        onAddAll={onAddAllShortage}
        onRemove={onRemove}
        warehouses={warehouses}
        warehouseValue={warehouseValue}
        onWarehouseChange={onWarehouseChange}
      />
      <CatalogSection
        open={open === "catalog"}
        onToggle={() => setOpen((o) => (o === "catalog" ? null : "catalog"))}
        addedCodes={addedCodes}
        onAdd={onAddItem}
        onRemove={onRemove}
      />
    </div>
  );
}

function SectionHeader({
  open,
  onToggle,
  icon,
  title,
  count,
  tone = "default",
}: {
  open: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  title: string;
  count?: number;
  tone?: "default" | "amber";
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold transition-colors",
        tone === "amber"
          ? "bg-amber-50 text-amber-800 hover:bg-amber-100/70"
          : "bg-muted/50 text-foreground hover:bg-muted",
      )}
    >
      <span className="flex items-center gap-2">
        {icon}
        {title}
        {count !== undefined && count > 0 && (
          <span className="text-xs font-normal text-muted-foreground">· {count}종</span>
        )}
      </span>
      <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
    </button>
  );
}

// 1) 부족/품절 재고 — 필요 창고 선택 시에만 데이터 조회
function ShortageSection({
  open,
  onToggle,
  warehouseId,
  addedCodes,
  onAdd,
  onAddAll,
  onRemove,
  warehouses,
  warehouseValue,
  onWarehouseChange,
}: {
  open: boolean;
  onToggle: () => void;
  warehouseId: number | undefined;
  addedCodes: string[];
  onAdd: (item: ShortageStock) => void;
  onAddAll: (items: ShortageStock[]) => void;
  onRemove: (code: string) => void;
  warehouses: WarehouseOpt[];
  warehouseValue: string;
  onWarehouseChange: (id: string) => void;
}) {
  const { data: items, isLoading } = useShortageStocks(warehouseId);
  const addable = (items ?? []).filter((it) => !addedCodes.includes(it.sku));

  const [page, setPage] = useState(1);
  const list = items ?? [];
  const addedCount = list.filter((it) => addedCodes.includes(it.sku)).length;
  const allAdded = list.length > 0 && addedCount === list.length;
  const toggleAll = () => {
    if (allAdded) list.forEach((it) => onRemove(it.sku));
    else onAddAll(addable);
  };
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="overflow-hidden rounded-lg border border-amber-300 bg-card shadow-sm">
      <SectionHeader
        open={open}
        onToggle={onToggle}
        tone="amber"
        icon={<AlertTriangle className="size-4" />}
        title="부족/품절 재고"
        count={items?.length}
      />
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-in-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <div className="border-t border-amber-300/60">
            {/* 필요 창고 선택 — 여기서 바로 고르면 발주서에도 반영된다 */}
            <div className="flex items-center gap-2 border-b border-amber-300/40 bg-amber-50/40 px-4 py-2.5">
              <span className="shrink-0 text-xs font-medium text-amber-800">필요 창고</span>
              <Select value={warehouseValue} onValueChange={(v) => onWarehouseChange(v ?? "")}>
                <SelectTrigger className="h-8 w-full">
                  <SelectValue>
                    {(v: string) =>
                      warehouses.find((w) => w.id === v)?.label ?? (
                        <span className="text-muted-foreground">창고 선택</span>
                      )
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.label}
                      <span className="ml-1.5 text-xs text-muted-foreground">{w.id}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {warehouseId === undefined ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                <b>필요 창고</b>를 선택하면 부족·품절 재고를 보여드려요.
              </div>
            ) : isLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                부족 재고 확인 중…
              </div>
            ) : !items || items.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                이 창고에 안전재고 미만 부품이 없어요.
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-4 py-2">
                  <input
                    ref={(cb) => {
                      if (cb) cb.indeterminate = addedCount > 0 && !allAdded;
                    }}
                    type="checkbox"
                    className="size-4 shrink-0 accent-primary"
                    checked={allAdded}
                    onChange={toggleAll}
                  />
                  <span className="text-xs text-muted-foreground">전체 선택</span>
                  <span className="ml-auto text-xs text-muted-foreground">총 {list.length}종</span>
                </div>
                <div className="divide-y divide-border">
                  {pageItems.map((it) => (
                    <ShortageRow
                      key={it.sku}
                      item={it}
                      added={addedCodes.includes(it.sku)}
                      onAdd={onAdd}
                      onRemove={onRemove}
                    />
                  ))}
                </div>
                {totalPages > 1 && (
                  <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ShortageRow({
  item,
  added,
  onAdd,
  onRemove,
}: {
  item: ShortageStock;
  added: boolean;
  onAdd: (item: ShortageStock) => void;
  onRemove: (code: string) => void;
}) {
  const isNone = item.status === "NONE";
  return (
    <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-muted/30">
      <input
        type="checkbox"
        className="size-4 shrink-0 accent-primary"
        checked={added}
        onChange={() => (added ? onRemove(item.sku) : onAdd(item))}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-sm">
          <span className="truncate">{item.itemName}</span>
          {isNone && (
            <span className="shrink-0 rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-600">
              품절
            </span>
          )}
        </div>
        <div className="text-xs text-muted-foreground">{item.sku}</div>
      </div>
      <div className="whitespace-nowrap text-sm text-muted-foreground">
        가용{" "}
        <span className={`font-medium ${isNone ? "text-red-600" : "text-foreground"}`}>
          {item.availableStock}
        </span>{" "}
        / 안전 {item.safetyStock}
      </div>
      <div
        className={`w-12 text-right text-sm font-semibold ${isNone ? "text-red-600" : "text-amber-600"}`}
      >
        −{item.shortageQty}
      </div>
    </label>
  );
}

// 2) 전체 품목 — 검색·카테고리로 탐색 (재고 상태 무관)
function CatalogSection({
  open,
  onToggle,
  addedCodes,
  onAdd,
  onRemove,
}: {
  open: boolean;
  onToggle: () => void;
  addedCodes: string[];
  onAdd: (opt: ItemOption) => void;
  onRemove: (code: string) => void;
}) {
  const [category, setCategory] = useState("");
  const [rawInput, setRawInput] = useState("");
  const [search, setSearch] = useState("");

  // 입력 디바운스 — 서버 검색 호출 빈도 절감
  useEffect(() => {
    const t = setTimeout(() => setSearch(rawInput.trim()), 250);
    return () => clearTimeout(t);
  }, [rawInput]);

  const { data: categories = [] } = useItemCategories();
  const { data: items = [], isFetching } = useItemsByCategory(category, search);
  const browsing = !!(category || search);
  const toggleCategory = (c: string) => setCategory((prev) => (prev === c ? "" : c));

  // 페이지네이션 — 검색·카테고리 바뀌면 1페이지로 (렌더 중 이전값 비교, effect 불필요)
  const [page, setPage] = useState(1);
  const filterKey = `${category} ${search}`;
  const [prevKey, setPrevKey] = useState(filterKey);
  if (filterKey !== prevKey) {
    setPrevKey(filterKey);
    setPage(1);
  }
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <SectionHeader
        open={open}
        onToggle={onToggle}
        icon={<Package className="size-4" />}
        title="전체 품목"
        count={browsing ? items.length : undefined}
      />
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-in-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border">
            <div className="space-y-2.5 border-b border-border p-3">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  placeholder="품목명 · SKU 검색"
                  className="pl-8"
                />
              </div>
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCategory(c)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs transition-colors",
                        category === c
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border/60 text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!browsing ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                검색어를 입력하거나 카테고리를 선택해 품목을 둘러보세요.
              </div>
            ) : isFetching ? (
              <div className="p-6 text-center text-sm text-muted-foreground">불러오는 중…</div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                조건에 맞는 품목이 없습니다.
              </div>
            ) : (
              <>
                <div className="divide-y divide-border">
                  {pageItems.map((it) => {
                    const added = addedCodes.includes(it.code);
                    return (
                      <label
                        key={it.id}
                        className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-muted/30"
                      >
                        <input
                          type="checkbox"
                          className="size-4 shrink-0 accent-primary"
                          checked={added}
                          onChange={() => (added ? onRemove(it.code) : onAdd(it))}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm">{it.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {it.code} · {it.category}
                          </div>
                        </div>
                        <div className="whitespace-nowrap text-sm text-muted-foreground">
                          ₩{it.unitPrice.toLocaleString("ko-KR")}
                          <span className="ml-1 text-xs">/ {it.unit}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
                {totalPages > 1 && (
                  <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
