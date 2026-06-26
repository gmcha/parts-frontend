import { type ReactNode, useRef, useState } from "react";
import { useSearchParams } from "react-router";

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

// 전체 선택지 sentinel — 선택 시 warehouseCode 미전달(백엔드 전체 창고 합산).
const ALL_SCOPE = "ALL";

// 관리자 통합 대시보드 지점 섹션: 전체 또는 활성 DEALER 창고(=지점) 선택.
// 창고코드 == tenancyCode. 지점 so/todos는 ADMIN이 미지정 시 400이라 전체는 "ALL"을 보낸다
// (ALL_SCOPE 값 자체가 "ALL"). 재고만 ALL 대신 scope=BRANCH로 따로 처리(BranchDashboardPage).
function BranchSection() {
  const [picked, setPicked] = useState<string>(ALL_SCOPE);
  const { data: warehouses } = useWarehouses();
  const dealers = (warehouses ?? []).filter((w) => w.active && w.type === "DEALER");
  const warehouseCode = picked;

  return (
    <div className="-mt-2 flex flex-col gap-6">
      <div className="flex items-center justify-start gap-2">
        <Select value={picked} onValueChange={(v) => v && setPicked(v)}>
          <SelectTrigger className="w-48">
            <SelectValue>
              {(v: string) =>
                v === ALL_SCOPE
                  ? "전체 지점"
                  : (dealers.find((w) => w.code === v)?.name ?? "지점 선택")
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_SCOPE}>전체 지점</SelectItem>
            {dealers.map((w) => (
              <SelectItem key={w.code} value={w.code}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <BranchDashboardPage embedded warehouseCode={warehouseCode} stockScope="BRANCH" />
    </div>
  );
}

// 본사 섹션: 전체 또는 활성 HQ 창고 선택. 전체면 warehouseCode 미전달(전체 합산).
function HqSection({ embedded = true }: { embedded?: boolean }) {
  const [picked, setPicked] = useState<string>(ALL_SCOPE);
  const { data: warehouses } = useWarehouses();
  const hqs = (warehouses ?? []).filter((w) => w.active && w.type === "HQ");
  const warehouseCode = picked === ALL_SCOPE ? undefined : picked;

  return (
    <div className={`flex flex-col gap-6 ${embedded ? "-mt-2" : ""}`}>
      {!embedded && (
        <div>
          <p className="text-sm text-muted-foreground">대시보드</p>
          <h1 className="mt-1 text-2xl font-bold">본사 대시보드</h1>
        </div>
      )}
      <div className="flex items-center justify-start gap-2">
        <Select value={picked} onValueChange={(v) => v && setPicked(v)}>
          <SelectTrigger className="w-48">
            <SelectValue>
              {(v: string) =>
                v === ALL_SCOPE
                  ? "전체 본사"
                  : (hqs.find((w) => w.code === v)?.name ?? "본사 창고 선택")
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_SCOPE}>전체 본사</SelectItem>
            {hqs.map((w) => (
              <SelectItem key={w.code} value={w.code}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <HqDashboardPage embedded warehouseCode={warehouseCode} />
    </div>
  );
}

type AdminTab = "HQ" | "BRANCH";

// 본사/지점 탭 — 위아래 스크롤 대신 탭 전환.
function AdminDashboard() {
  // 탭을 URL 쿼리(?tab=BRANCH)에 저장 → 할 일 등으로 갔다가 뒤로가기 시 같은 탭으로 복귀.
  // (로컬 useState면 remount로 본사 탭으로 리셋됨.)
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: AdminTab = searchParams.get("tab") === "BRANCH" ? "BRANCH" : "HQ";
  const tabBarRef = useRef<HTMLDivElement>(null);
  // 탭 클릭 시 탭 바를 화면 상단으로 올려(제목 가림) 본문이 한 번에 보이게.
  const selectTab = (t: AdminTab) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", t);
        return next;
      },
      { replace: true },
    );
    requestAnimationFrame(() =>
      tabBarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">대시보드</p>
        <h1 className="mt-1 text-2xl font-bold">통합 대시보드</h1>
      </div>

      <div ref={tabBarRef} className="flex gap-1 border-b border-zinc-300 dark:border-zinc-700">
        <TabButton active={tab === "HQ"} onClick={() => selectTab("HQ")}>
          본사 현황
        </TabButton>
        <TabButton active={tab === "BRANCH"} onClick={() => selectTab("BRANCH")}>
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
