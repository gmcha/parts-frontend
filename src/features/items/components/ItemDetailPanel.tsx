import { Pencil, Power, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useRole } from "@/features/auth/hooks/useRole";

import { useItem, useSetItemStatus } from "../api/items";
import { EditItemDialog } from "./EditItemDialog";
import { ItemStatusBadge } from "./ItemStatusBadge";

// 재고 집계가 inventory(8083) 연동 전이면 null → "—"
const fmt = (n: number | null) => (n != null ? n.toLocaleString("ko-KR") : "—");

interface StatProps {
  label: string;
  value: string;
  hint?: string;
}

function Stat({ label, value, hint }: StatProps) {
  return (
    <div className="rounded-lg border border-border/40 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

interface Props {
  code: string;
  onClose: () => void;
}

export function ItemDetailPanel({ code, onClose }: Props) {
  const { isHq } = useRole();
  const { data: item, isLoading } = useItem(code);
  const { mutate: setStatus, isPending: isToggling } = useSetItemStatus();
  const [editOpen, setEditOpen] = useState(false);

  if (isLoading || !item) {
    return (
      <div className="rounded-lg border border-border/40 p-10 text-center text-sm text-muted-foreground">
        {isLoading ? "불러오는 중…" : "부품 정보를 불러오지 못했습니다."}
      </div>
    );
  }

  const isActive = item.status === "ACTIVE";

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border/40 p-5">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{item.code}</p>
          <h2 className="mt-1 text-xl font-bold">{item.name}</h2>
          <div className="mt-2">
            <ItemStatusBadge status={item.status} />
          </div>
        </div>
        <button
          type="button"
          aria-label="상세 닫기"
          onClick={onClose}
          className="rounded-md p-1 text-muted-foreground hover:bg-muted"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="총 현재고"
          value={fmt(item.totalStock)}
          hint={item.warehouseCount != null ? `${item.warehouseCount}개 창고` : "재고 연동 예정"}
        />
        <Stat label="부족 창고" value={fmt(item.shortageWarehouses)} hint="안전 재고 미만 운영" />
        <Stat
          label="최근 30일 출고"
          value={item.shipped30d != null ? `${item.shipped30d.toLocaleString("ko-KR")}건` : "—"}
          hint="출고 건수"
        />
        <Stat label="현재 단가" value={`₩ ${item.unitPrice.toLocaleString("ko-KR")}`} />
      </div>

      {/* 기본 정보 */}
      <div className="grid grid-cols-2 gap-4 border-t pt-5">
        <Info label="카테고리" value={item.category} />
        <Info label="안전재고 기준" value={item.safetyStock.toLocaleString("ko-KR")} />
        <Info label="단위" value={item.unit} />
        <Info label="등록일" value={item.createdAt} />
      </div>

      {/* 액션 — ADMIN·HQ_*만 (지점 미노출) */}
      {isHq && (
        <div className="flex justify-end gap-2 border-t pt-5">
          <Button variant="outline" className="gap-1.5" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" />
            수정
          </Button>
          <Button
            variant="outline"
            className={isActive ? "gap-1.5 text-destructive hover:text-destructive" : "gap-1.5"}
            disabled={isToggling}
            onClick={() => setStatus({ code: item.code, status: isActive ? "INACTIVE" : "ACTIVE" })}
          >
            <Power className="size-4" />
            {isActive ? "비활성화" : "활성화"}
          </Button>
          <EditItemDialog sku={code} open={editOpen} onOpenChange={setEditOpen} />
        </div>
      )}
    </div>
  );
}
