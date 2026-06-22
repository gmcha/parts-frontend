import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/apiError";

import { useVendorOptions } from "../api/orderFormData";
import {
  type ReplenishOrderGroup,
  type ReplenishRow,
  useCreateReplenishOrders,
  useReplenishCandidates,
} from "../api/replenishment";

interface RowState {
  vendorCode?: string;
  qty?: number;
  included?: boolean;
}

const rowKey = (r: ReplenishRow) => `${r.sku}__${r.warehouseCode}`;

export function ReplenishWorklistPage() {
  const { data: rows, isLoading } = useReplenishCandidates();
  const { data: vendors = [] } = useVendorOptions();
  const create = useCreateReplenishOrders();
  const [overrides, setOverrides] = useState<Record<string, RowState>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  // 공급사는 기본값 없음(수동 선택), 수량=부족분, 포함=off. 변경분만 overrides에 저장.
  const effVendor = (r: ReplenishRow) => overrides[rowKey(r)]?.vendorCode;
  const effQty = (r: ReplenishRow) => overrides[rowKey(r)]?.qty ?? r.shortageQty;
  const effIncluded = (r: ReplenishRow) => overrides[rowKey(r)]?.included ?? false;
  const setRow = (r: ReplenishRow, patch: RowState) =>
    setOverrides((o) => ({ ...o, [rowKey(r)]: { ...o[rowKey(r)], ...patch } }));

  // 선택(체크+공급사선택)된 행을 (공급사, 창고)로 묶어 발주 그룹 구성
  const buildGroups = (): ReplenishOrderGroup[] => {
    const map = new Map<string, ReplenishOrderGroup>();
    for (const r of rows ?? []) {
      if (!effIncluded(r)) continue;
      const vendorCode = effVendor(r);
      if (!vendorCode) continue;
      const key = `${vendorCode}__${r.warehouseCode}`;
      const grp = map.get(key) ?? { vendorCode, warehouseCode: r.warehouseCode, lines: [] };
      grp.lines.push({ sku: r.sku, quantity: effQty(r) });
      map.set(key, grp);
    }
    return [...map.values()];
  };

  const groups = buildGroups();
  const selectedLines = groups.reduce((s, g) => s + g.lines.length, 0);
  // 체크는 했지만 공급사 미선택 → 발주에서 제외됨(경고)
  const checkedNoVendor = (rows ?? []).filter((r) => effIncluded(r) && !effVendor(r)).length;

  const doCreate = async () => {
    if (groups.length === 0) return;
    try {
      const n = await create.mutateAsync(groups);
      setOverrides({});
      setConfirmOpen(false);
      setDone(n);
    } catch {
      // 실패 메시지는 다이얼로그 내 배너에서 표시
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">
          <Link to="/purchase-orders" className="hover:underline">
            구매 발주
          </Link>{" "}
          › 발주 필요
        </p>
        <div className="mt-1 flex items-center gap-3">
          <Link
            to="/purchase-orders"
            aria-label="목록으로"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <h1 className="text-2xl font-bold">발주 필요 (부족 재고)</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          안전재고 미만·품절 부품 목록입니다. 발주할 항목을 고르고 공급사를 선택해 한 번에 발주를
          생성하세요.
        </p>
      </div>

      {done !== null && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-300/50 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>발주 {done}건이 임시저장(DRAFT)으로 생성됐어요.</span>
          <Link to="/purchase-orders" className="font-medium underline">
            발주 목록 보기
          </Link>
        </div>
      )}

      <div className="rounded-lg border border-border/40">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
        ) : !rows ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            데이터를 불러오지 못했습니다.
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            부족/품절 재고가 없습니다 👍
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>부품</TableHead>
                <TableHead>창고</TableHead>
                <TableHead>가용/안전</TableHead>
                <TableHead>부족</TableHead>
                <TableHead>공급사</TableHead>
                <TableHead>발주수량</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={rowKey(r)}>
                  <TableCell>
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={effIncluded(r)}
                      onChange={(e) => setRow(r, { included: e.target.checked })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span>{r.itemName}</span>
                      {r.status === "NONE" && (
                        <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-600">
                          품절
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{r.sku}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.warehouseName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    <span className={r.status === "NONE" ? "font-medium text-red-600" : ""}>
                      {r.availableStock}
                    </span>{" "}
                    / {r.safetyStock}
                  </TableCell>
                  <TableCell className="font-semibold text-amber-600">−{r.shortageQty}</TableCell>
                  <TableCell>
                    <Select
                      value={effVendor(r) ?? ""}
                      onValueChange={(v) => setRow(r, { vendorCode: v ?? undefined })}
                    >
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="공급사 선택">
                          {(v: string) => vendors.find((x) => x.id === v)?.label ?? "공급사 선택"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {vendors.map((v) => (
                          <SelectItem key={v.id} value={v.id}>
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={1}
                      className="w-20 text-center"
                      value={effQty(r)}
                      onChange={(e) => setRow(r, { qty: Math.max(1, Number(e.target.value) || 1) })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* 액션 바 */}
      <div className="flex items-center justify-between rounded-lg border border-border/40 px-5 py-4">
        <div className="text-sm text-muted-foreground">
          선택 {selectedLines}건 · 공급사·창고별 {groups.length}개 발주로 생성
          {checkedNoVendor > 0 && (
            <span className="ml-2 text-amber-600">(공급사 미선택 {checkedNoVendor}건은 제외)</span>
          )}
        </div>
        <Button onClick={() => setConfirmOpen(true)} disabled={groups.length === 0}>
          선택 발주 생성
        </Button>
      </div>

      {/* 발주 생성 확인 */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>발주를 생성할까요?</DialogTitle>
            <DialogDescription>
              선택한 {selectedLines}개 품목을 공급사·창고별 {groups.length}건의 발주로 만듭니다.
              발주는 <b>임시저장(DRAFT)</b> 상태로 생성되며, 도착 예정일은 오늘 +7일로 설정됩니다.
            </DialogDescription>
          </DialogHeader>
          {create.error && (
            <p className="text-sm text-destructive">{getApiErrorMessage(create.error)}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
              취소
            </Button>
            <Button type="button" onClick={doCreate} disabled={create.isPending}>
              {create.isPending ? "생성 중…" : `${groups.length}건 발주 생성`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
