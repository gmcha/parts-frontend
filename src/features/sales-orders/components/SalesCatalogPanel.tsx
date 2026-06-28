import { AlertTriangle, ChevronDown, Package, Search } from "lucide-react";
import { useEffect, useState } from "react";

import { Pagination } from "@/components/common/Pagination";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 6; // 리스트당 표시 개수

// 부족 재고 응답엔 단가가 없어, 데이터 연동 전까지 sku 기반 임시 단가를 보여준다.
const mockPrice = (sku: string) => {
  let h = 0;
  for (let i = 0; i < sku.length; i++) h = (h * 31 + sku.charCodeAt(i)) >>> 0;
  return ((h % 49) + 1) * 10000; // 1만~49만
};

import { type ItemOption, useItemCategories, useItemSearch } from "../api/itemSearch";
import { type ShortageStock, useShortageStocks } from "../api/shortageStocks";
import { StockBadge } from "./StockBadge";

interface Props {
  warehouseCode: string | undefined; // 내 지점 창고 (부족 재고 조회 기준)
  addedSkus: string[]; // 이미 담긴 sku → 체크 표시
  onAddShortage: (item: ShortageStock) => void;
  onAddAllShortage: (items: ShortageStock[]) => void;
  onAddItem: (opt: ItemOption) => void;
  onRemove: (sku: string) => void; // 체크 해제 시 요청서에서 제거
}

/**
 * 좌측 카탈로그 패널 (지점) — 두 아코디언으로 요청 품목을 둘러보고 담는다.
 *  1) 부족/품절 재고: 내 지점 창고 기준 (안전재고 미만 + 품절)
 *  2) 전체 품목: 검색·카테고리로 탐색하는 활성 품목 카탈로그
 */
export function SalesCatalogPanel({
  warehouseCode,
  addedSkus,
  onAddShortage,
  onAddAllShortage,
  onAddItem,
  onRemove,
}: Props) {
  // 둘 중 하나만 열림(배타). 열린 헤더 재클릭 시 닫힘.
  const [open, setOpen] = useState<"shortage" | "catalog" | null>("shortage");

  return (
    <div className="flex flex-col gap-4">
      <ShortageSection
        open={open === "shortage"}
        onToggle={() => setOpen((o) => (o === "shortage" ? null : "shortage"))}
        warehouseCode={warehouseCode}
        addedSkus={addedSkus}
        onAdd={onAddShortage}
        onAddAll={onAddAllShortage}
        onRemove={onRemove}
      />
      <CatalogSection
        open={open === "catalog"}
        onToggle={() => setOpen((o) => (o === "catalog" ? null : "catalog"))}
        addedSkus={addedSkus}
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
        "flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium",
        tone === "amber" ? "bg-amber-50 text-amber-800" : "bg-muted/40 text-foreground",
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

// 1) 부족/품절 재고 — 내 지점 창고 기준
function ShortageSection({
  open,
  onToggle,
  warehouseCode,
  addedSkus,
  onAdd,
  onAddAll,
  onRemove,
}: {
  open: boolean;
  onToggle: () => void;
  warehouseCode: string | undefined;
  addedSkus: string[];
  onAdd: (item: ShortageStock) => void;
  onAddAll: (items: ShortageStock[]) => void;
  onRemove: (sku: string) => void;
}) {
  const { data: items, isLoading } = useShortageStocks(warehouseCode);
  const addable = (items ?? []).filter((it) => !addedSkus.includes(it.sku));

  const [page, setPage] = useState(1);
  const list = items ?? [];
  const addedCount = list.filter((it) => addedSkus.includes(it.sku)).length;
  const allAdded = list.length > 0 && addedCount === list.length;
  const toggleAll = () => {
    if (allAdded) list.forEach((it) => onRemove(it.sku));
    else onAddAll(addable);
  };
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="overflow-hidden rounded-lg border border-amber-300/60">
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
          <div className="border-t border-amber-300/40">
            {warehouseCode === undefined ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                지점 정보를 불러오는 중…
              </div>
            ) : isLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                부족 재고 확인 중…
              </div>
            ) : !items || items.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                우리 지점에 안전재고 미만 부품이 없어요.
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 border-b border-border/40 bg-muted/30 px-4 py-2">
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
                <div className="divide-y divide-border/40">
                  {pageItems.map((it) => (
                    <ShortageRow
                      key={it.sku}
                      item={it}
                      added={addedSkus.includes(it.sku)}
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
  onRemove: (sku: string) => void;
}) {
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
          <span className="truncate">{item.name}</span>
          <StockBadge level={item.level} />
        </div>
        <div className="text-xs text-muted-foreground">{item.sku}</div>
      </div>
      <div className="whitespace-nowrap text-xs text-muted-foreground">
        현재 {item.currentStock} / 안전 {item.safetyStock}
      </div>
      <div className="w-20 text-right text-sm text-muted-foreground">
        ₩{mockPrice(item.sku).toLocaleString("ko-KR")}
      </div>
      <div className="w-16 text-right text-sm">
        권장 <span className="font-semibold text-primary">{item.suggestQty}</span>
      </div>
    </label>
  );
}

// 2) 전체 품목 — 검색·카테고리로 탐색 (재고 상태 무관)
function CatalogSection({
  open,
  onToggle,
  addedSkus,
  onAdd,
  onRemove,
}: {
  open: boolean;
  onToggle: () => void;
  addedSkus: string[];
  onAdd: (opt: ItemOption) => void;
  onRemove: (sku: string) => void;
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
  const { data: items = [], isFetching } = useItemSearch(category, search);
  const browsing = !!(category || search);
  const toggleCategory = (c: string) => setCategory((prev) => (prev === c ? "" : c));

  // 페이지네이션 — 검색·카테고리 바뀌면 1페이지로 (렌더 중 이전값 비교, effect 불필요)
  const [page, setPage] = useState(1);
  const filterKey = `${category} ${search}`;
  const [prevKey, setPrevKey] = useState(filterKey);
  if (filterKey !== prevKey) {
    setPrevKey(filterKey);
    setPage(1);
  }
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="overflow-hidden rounded-lg border border-border/40">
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
          <div className="border-t border-border/40">
            <div className="space-y-2.5 border-b border-border/40 p-3">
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
                <div className="divide-y divide-border/40">
                  {pageItems.map((it) => {
                    const added = addedSkus.includes(it.sku);
                    return (
                      <label
                        key={it.id}
                        className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-muted/30"
                      >
                        <input
                          type="checkbox"
                          className="size-4 shrink-0 accent-primary"
                          checked={added}
                          onChange={() => (added ? onRemove(it.sku) : onAdd(it))}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm">{it.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {it.sku} · {it.category}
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
