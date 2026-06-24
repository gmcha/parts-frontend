import { AlertTriangle, Check, ChevronDown, Package, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { type ItemOption, useItemCategories, useItemsByCategory } from "../api/itemOptions";
import { type ShortageStock, useShortageStocks } from "../api/shortageStocks";

interface Props {
  warehouseId: number | undefined; // 선택된 필요 창고 (부족 재고 조회 기준)
  addedCodes: string[]; // 이미 담긴 partCode → '담기' 비활성
  onAddShortage: (item: ShortageStock) => void;
  onAddAllShortage: (items: ShortageStock[]) => void;
  onAddItem: (opt: ItemOption) => void;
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
}: Props) {
  const [openShortage, setOpenShortage] = useState(true);
  const [openCatalog, setOpenCatalog] = useState(true);

  return (
    <div className="flex flex-col gap-4">
      <ShortageSection
        open={openShortage}
        onToggle={() => setOpenShortage((v) => !v)}
        warehouseId={warehouseId}
        addedCodes={addedCodes}
        onAdd={onAddShortage}
        onAddAll={onAddAllShortage}
      />
      <CatalogSection
        open={openCatalog}
        onToggle={() => setOpenCatalog((v) => !v)}
        addedCodes={addedCodes}
        onAdd={onAddItem}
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
}: {
  open: boolean;
  onToggle: () => void;
  warehouseId: number | undefined;
  addedCodes: string[];
  onAdd: (item: ShortageStock) => void;
  onAddAll: (items: ShortageStock[]) => void;
}) {
  const { data: items, isLoading } = useShortageStocks(warehouseId);
  const addable = (items ?? []).filter((it) => !addedCodes.includes(it.sku));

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
      {open && (
        <div className="border-t border-amber-300/60">
          {warehouseId === undefined ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              우측에서 <b>필요 창고</b>를 먼저 선택하세요.
            </div>
          ) : isLoading ? (
            <div className="p-6 text-center text-sm text-muted-foreground">부족 재고 확인 중…</div>
          ) : !items || items.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              이 창고에 안전재고 미만 부품이 없어요.
            </div>
          ) : (
            <>
              <div className="divide-y divide-border">
                {items.map((it) => (
                  <ShortageRow
                    key={it.sku}
                    item={it}
                    added={addedCodes.includes(it.sku)}
                    onAdd={onAdd}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2.5">
                <span className="text-xs text-muted-foreground">
                  필요한 항목만 담거나, 부족분을 한 번에 담으세요
                </span>
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  disabled={addable.length === 0}
                  onClick={() => onAddAll(addable)}
                >
                  <Plus className="size-4" />
                  부족분 전체 담기
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ShortageRow({
  item,
  added,
  onAdd,
}: {
  item: ShortageStock;
  added: boolean;
  onAdd: (item: ShortageStock) => void;
}) {
  const isNone = item.status === "NONE";
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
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
      {added ? (
        <span className="flex items-center gap-1 px-2 text-xs text-emerald-600">
          <Check className="size-3.5" />
          담김
        </span>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onAdd(item)}
          className="h-7"
        >
          담기
        </Button>
      )}
    </div>
  );
}

// 2) 전체 품목 — 검색·카테고리로 탐색 (재고 상태 무관)
function CatalogSection({
  open,
  onToggle,
  addedCodes,
  onAdd,
}: {
  open: boolean;
  onToggle: () => void;
  addedCodes: string[];
  onAdd: (opt: ItemOption) => void;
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

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <SectionHeader
        open={open}
        onToggle={onToggle}
        icon={<Package className="size-4" />}
        title="전체 품목"
        count={browsing ? items.length : undefined}
      />
      {open && (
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
            <div className="max-h-96 divide-y divide-border overflow-y-auto">
              {items.map((it) => {
                const added = addedCodes.includes(it.code);
                return (
                  <div key={it.id} className="flex items-center gap-3 px-4 py-2.5">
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
                    {added ? (
                      <span className="flex items-center gap-1 px-2 text-xs text-emerald-600">
                        <Check className="size-3.5" />
                        담김
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onAdd(it)}
                        className="h-7"
                      >
                        담기
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
