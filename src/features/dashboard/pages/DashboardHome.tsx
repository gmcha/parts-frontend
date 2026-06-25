import { type ReactNode, useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRole } from "@/features/auth/hooks/useRole";
import { useWarehouses } from "@/features/inventory/api/warehouses";

import { BranchDashboardPage } from "./BranchDashboardPage";
import { HqDashboardPage } from "./HqDashboardPage";

// 관리자 통합 대시보드 지점 섹션: 활성 DEALER 창고(=지점) 드랍다운으로 조회 대상 선택.
// 창고코드 == tenancyCode 라 선택값을 그대로 warehouseCode로 내려보낸다. 전 지점 선택지 없음 — 항상 단일 지점.
function BranchSection() {
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const { data: warehouses, isLoading, isError } = useWarehouses();
  const dealers = (warehouses ?? []).filter((w) => w.active && w.type === "DEALER");
  // 미선택이면 첫 지점 기본.
  const selected = picked ?? dealers[0]?.code;

  return (
    <div className="-mt-2 flex flex-col gap-6">
      <div className="flex items-center justify-start gap-2">
        <Select
          value={selected ?? ""}
          onValueChange={(v) => setPicked(v ?? undefined)}
          disabled={dealers.length === 0}
        >
          <SelectTrigger className="w-48">
            <SelectValue>
              {(v: string) => dealers.find((w) => w.code === v)?.name ?? "지점 선택"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {dealers.map((w) => (
              <SelectItem key={w.code} value={w.code}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {/* ADMIN은 warehouseCode 필수(없으면 400) — 지점 확정 전까지 발사 보류. */}
      {selected ? (
        <BranchDashboardPage embedded warehouseCode={selected} />
      ) : isLoading ? (
        <p className="text-sm text-muted-foreground">창고 목록 불러오는 중…</p>
      ) : isError ? (
        <p className="text-sm text-destructive">창고 목록을 불러오지 못했습니다.</p>
      ) : (
        <p className="text-sm text-muted-foreground">등록된 지점(DEALER) 창고가 없습니다.</p>
      )}
    </div>
  );
}

// 본사 재고 집계 대상 선택: 활성 HQ 창고 드랍다운. 선택 코드를 warehouseCode로 내려보낸다.
// (지점 섹션과 동일 패턴 — 재고 부족/품절을 창고별로 본다)
function HqSection({ embedded = true }: { embedded?: boolean }) {
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const { data: warehouses, isLoading, isError } = useWarehouses();
  const hqs = (warehouses ?? []).filter((w) => w.active && w.type === "HQ");
  // 미선택이면 첫 본사 창고 기본.
  const selected = picked ?? hqs[0]?.code;

  return (
    <div className={`flex flex-col gap-6 ${embedded ? "-mt-2" : ""}`}>
      {!embedded && (
        <div>
          <p className="text-sm text-muted-foreground">대시보드</p>
          <h1 className="mt-1 text-2xl font-bold">본사 대시보드</h1>
        </div>
      )}
      <div className="flex items-center justify-start gap-2">
        <Select
          value={selected ?? ""}
          onValueChange={(v) => setPicked(v ?? undefined)}
          disabled={hqs.length === 0}
        >
          <SelectTrigger className="w-48">
            <SelectValue>
              {(v: string) => hqs.find((w) => w.code === v)?.name ?? "본사 창고 선택"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {hqs.map((w) => (
              <SelectItem key={w.code} value={w.code}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {selected ? (
        <HqDashboardPage embedded warehouseCode={selected} />
      ) : isLoading ? (
        <p className="text-sm text-muted-foreground">창고 목록 불러오는 중…</p>
      ) : isError ? (
        <p className="text-sm text-destructive">창고 목록을 불러오지 못했습니다.</p>
      ) : (
        <p className="text-sm text-muted-foreground">등록된 본사(HQ) 창고가 없습니다.</p>
      )}
    </div>
  );
}

type AdminTab = "HQ" | "BRANCH";

// 본사/지점 탭 — 위아래 스크롤 대신 탭 전환.
function AdminDashboard() {
  const [tab, setTab] = useState<AdminTab>("HQ");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">대시보드</p>
        <h1 className="mt-1 text-2xl font-bold">통합 대시보드</h1>
      </div>

      <div className="flex gap-1 border-b border-zinc-300 dark:border-zinc-700">
        <TabButton active={tab === "HQ"} onClick={() => setTab("HQ")}>
          본사 현황
        </TabButton>
        <TabButton active={tab === "BRANCH"} onClick={() => setTab("BRANCH")}>
          지점 현황
        </TabButton>
      </div>

      {tab === "HQ" ? <HqSection /> : <BranchSection />}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`-mb-px border-b-2 px-4 py-2 text-sm font-bold transition ${
        active
          ? "border-primary text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * 루트("/") 대시보드. 역할로 분기.
 * - 관리자(ADMIN): 본사 + 지점 통합 대시보드
 * - 지점(BRANCH): 지점 대시보드
 * - 그 외(본사): 본사 대시보드
 */
export function DashboardHome() {
  const { user, isAdmin, isBranch, isLoading } = useRole();

  // 세션 미확보(로딩/실패) 시 대시보드 렌더 보류 → 본사로 오분기 방지(가드가 리다이렉트 처리).
  if (isLoading || !user) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        불러오는 중…
      </div>
    );
  }

  if (isAdmin) {
    return <AdminDashboard />;
  }

  return isBranch ? <BranchDashboardPage /> : <HqSection embedded={false} />;
}
