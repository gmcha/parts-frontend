import { Ban, Calendar, ChevronLeft, MapPin, Pencil, Power } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { Pagination } from "@/components/common/Pagination";
import { StatCard } from "@/components/common/StatCard";
import { Button } from "@/components/ui/button";
import { useRole } from "@/features/auth/hooks/useRole";
import { useBackFrom } from "@/hooks/useBackFrom";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatKstDate } from "@/lib/datetime";

import { useMovementReport } from "../api/movements";
import { useStockCounts, useStockList } from "../api/stocks";
import { useActivateWarehouse } from "../api/warehouseMutations";
import { useWarehouse } from "../api/warehouses";
import { DeactivateWarehouseDialog } from "../components/DeactivateWarehouseDialog";
import { EditWarehouseDialog } from "../components/EditWarehouseDialog";
import { MovementHistoryList } from "../components/MovementHistoryList";
import { WarehouseStatusBadge } from "../components/WarehouseStatusBadge";
import { WarehouseStockTable } from "../components/WarehouseStockTable";
import { WarehouseTypeBadge } from "../components/WarehouseTypeBadge";

const STOCK_PAGE_SIZE = 10;
const fmt = (n?: number) => (n === undefined ? "—" : n.toLocaleString("ko-KR"));

export function WarehouseDetailPage() {
  const { isHq } = useRole();
  const { code = "" } = useParams();
  // 작업 이력 등에서 진입했으면 뒤로 가기를 그곳으로(브레드크럼은 창고 목록 그대로).
  const backPath = useBackFrom("/warehouses");
  const [editOpen, setEditOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [page, setPage] = useState(1);

  const { data: warehouse, isLoading } = useWarehouse(code);
  const { data: counts } = useStockCounts(code);
  const warehouseId = warehouse?.id;
  const { data: stocks } = useStockList(
    { warehouseId, status: "ALL", sort: "itemName", page, pageSize: STOCK_PAGE_SIZE },
    Boolean(warehouseId),
  );
  const { data: movements } = useMovementReport(
    { warehouseId, page: 1, pageSize: 10 },
    Boolean(warehouseId),
  );
  const activate = useActivateWarehouse();
  const toggleError = activate.error;

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }
  if (!warehouse) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        창고 정보를 불러오지 못했습니다.
      </div>
    );
  }

  const stockTotal = stocks?.total ?? 0;
  const stockTotalPages = Math.max(1, Math.ceil(stockTotal / STOCK_PAGE_SIZE));
  const displayPage = Math.min(page, stockTotalPages);
  const recentMovements = movements?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            공통 정보 ›{" "}
            <Link to="/warehouses" className="hover:underline">
              창고
            </Link>{" "}
            › {warehouse.name}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <Link
              to={backPath}
              aria-label="목록으로"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <h1 className="text-2xl font-bold">{warehouse.name}</h1>
            <WarehouseTypeBadge type={warehouse.type} />
            <WarehouseStatusBadge active={warehouse.active} />
            <span className="text-sm text-muted-foreground">{warehouse.code}</span>
          </div>
        </div>
        {/* 등록/수정/비활성은 ADMIN·HQ_*만 (지점 미노출) */}
        {isHq && (
          <div className="flex gap-2">
            <Button variant="outline" className="gap-1.5" onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" />
              수정
            </Button>
            {warehouse.active ? (
              <Button
                variant="outline"
                className="gap-1.5 text-destructive hover:text-destructive"
                onClick={() => setDeactivateOpen(true)}
              >
                <Ban className="size-4" />
                비활성화
              </Button>
            ) : (
              <Button
                variant="outline"
                className="gap-1.5"
                disabled={activate.isPending}
                onClick={() => activate.mutate(warehouse.code)}
              >
                <Power className="size-4" />
                활성화
              </Button>
            )}
          </div>
        )}
      </div>

      {toggleError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(toggleError)}
        </div>
      )}

      {/* 이 창고 재고 현황 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="부족" value={fmt(counts?.shortage)} sub="안전재고 미만" danger />
        <StatCard label="품절" value={fmt(counts?.none)} sub="0EA" danger />
      </div>

      {/* 기본 정보 */}
      <div className="rounded-lg border border-border p-5">
        <p className="mb-4 text-sm font-medium">기본 정보</p>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">유형</p>
            <div className="mt-1.5">
              <WarehouseTypeBadge type={warehouse.type} />
            </div>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5" /> 주소
            </p>
            <p className="mt-1 text-sm">{warehouse.address}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="size-3.5" /> 생성일
            </p>
            <p className="mt-1 text-sm">{formatKstDate(warehouse.createdAt)}</p>
          </div>
        </div>
      </div>

      {/* 보유 재고 */}
      <div className="rounded-lg border border-border">
        <div className="flex items-center gap-2 px-5 py-4">
          <p className="text-sm font-medium">보유 재고</p>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {fmt(stockTotal)}종
          </span>
        </div>
        {stockTotal === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            보유 중인 재고가 없습니다.
          </div>
        ) : (
          <WarehouseStockTable data={stocks?.items ?? []} />
        )}
        <Pagination page={displayPage} totalPages={stockTotalPages} onChange={setPage} />
      </div>

      {/* 최근 입출고 */}
      <div className="rounded-lg border border-border">
        <p className="px-5 py-4 text-sm font-medium">최근 입출고</p>
        {recentMovements.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            최근 이동 내역이 없습니다.
          </div>
        ) : (
          <MovementHistoryList items={recentMovements} />
        )}
      </div>

      <EditWarehouseDialog warehouse={warehouse} open={editOpen} onOpenChange={setEditOpen} />
      <DeactivateWarehouseDialog
        code={warehouse.code}
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
      />
    </div>
  );
}
