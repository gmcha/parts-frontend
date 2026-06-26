import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  type LucideIcon,
  PackageCheck,
  ShoppingCart,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { useSession } from "@/features/auth/api/session";
import { useRole } from "@/features/auth/hooks/useRole";
import {
  type TodoItem,
  useBranchTodos,
  useHqSalesTodos,
  useHqTodos,
} from "@/features/dashboard/api/dashboard";

// 대시보드 할 일은 탭으로 전환하지만, 이 페이지는 분류마다 카드 섹션으로 나눠 보여준다.
// SIZE: 한 번에 받는 건수. procurement /dashboard/hq/todos가 size ≤ 20만 허용(@Max 20)이라 20이 상한.
// PREVIEW: 접힘 시 미리 보일 건수.
const SIZE = 20;
const PREVIEW = 5;

// 여기서 SO 상세로 들어가면 상세의 뒤로 가기·브레드크럼이 목록 대신 이 페이지로 돌아오도록
// 진입 경로를 라우터 state로 넘긴다. (useSoNav가 soNavFrom을 읽어 오버라이드)
const NAV_STATE = {
  state: { soNavFrom: { path: "/mypage/todos", label: "나의 할 일", group: "MY" } },
};

// 분류별 강조색 — 아이콘 원형 + 건수 pill.
const ACCENT = {
  blue: { icon: "bg-blue-50 text-blue-600", pill: "bg-blue-100 text-blue-700" },
  emerald: { icon: "bg-emerald-50 text-emerald-600", pill: "bg-emerald-100 text-emerald-700" },
  violet: { icon: "bg-violet-50 text-violet-600", pill: "bg-violet-100 text-violet-700" },
} as const;
type Accent = keyof typeof ACCENT;

export function MyTodoPage() {
  const { isBranch } = useRole();
  // 대시보드 KPI 카드에서 ?focus=<섹션키>로 진입 → 해당 섹션으로 스크롤 + 강조 애니메이션.
  const [searchParams] = useSearchParams();
  const focus = searchParams.get("focus") ?? undefined;

  useEffect(() => {
    if (!focus) return;
    // 섹션 엘리먼트는 데이터 로딩과 무관하게 즉시 렌더되므로 마운트 직후 존재한다.
    const el = document.getElementById(`todo-${focus}`);
    if (!el) return;
    // 경로 이동 시 ChatDockLayout이 main 스크롤을 top으로 리셋(useEffect)한다. 그 리셋이
    // 이 effect 뒤에 실행돼 smooth 스크롤을 덮으므로(특히 맨 아래 섹션), rAF로 한 프레임
    // 미뤄 리셋 다음에 실행되게 한다.
    const raf = requestAnimationFrame(() =>
      el.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
    return () => cancelAnimationFrame(raf);
  }, [focus]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">MY › 나의 할 일</p>
        <h1 className="mt-1 text-2xl font-bold">나의 할 일</h1>
        <p className="mt-1 text-sm text-muted-foreground">승인·입고 등 처리할 작업을 모았습니다.</p>
      </div>
      {isBranch ? <BranchTodos focus={focus} /> : <HqTodos focus={focus} />}
    </div>
  );
}

// 지점 — 지점 구매 승인 / 입고 처리.
function BranchTodos({ focus }: { focus?: string }) {
  const navigate = useNavigate();
  const approval = useBranchTodos("PENDING_APPROVAL", SIZE);
  const arrival = useBranchTodos("DELAYED_ARRIVAL", SIZE);
  const go = (no: string) => navigate(`/purchase-orders/requests/${no}`, NAV_STATE);
  return (
    <div className="flex flex-col gap-5">
      <TodoSection
        sectionKey="PENDING_APPROVAL"
        focus={focus}
        title="지점 구매 승인"
        icon={ClipboardCheck}
        accent="blue"
        count={approval.data?.pendingApprovalCount}
        loading={approval.isLoading}
        items={approval.data?.items ?? []}
        onItemClick={go}
      />
      <TodoSection
        sectionKey="DELAYED_ARRIVAL"
        focus={focus}
        title="입고 처리"
        icon={PackageCheck}
        accent="emerald"
        count={arrival.data?.delayedArrivalCount}
        loading={arrival.isLoading}
        items={arrival.data?.items ?? []}
        onItemClick={go}
      />
    </div>
  );
}

// 본사 — 구매 승인 / 입고 처리 / 판매 승인 (HQ 스태프는 입고 처리만).
function HqTodos({ focus }: { focus?: string }) {
  const navigate = useNavigate();
  const { data: sessionUser } = useSession();
  const isHqStaff = sessionUser?.tenancyType === "HQ" && sessionUser?.role === "STAFF";
  const purchase = useHqTodos("PURCHASE_APPROVAL", SIZE);
  const receiving = useHqTodos("RECEIVING_PENDING", SIZE);
  const sales = useHqSalesTodos(SIZE);
  const goPo = (no: string) => navigate(`/purchase-orders/${no}`, NAV_STATE);
  const goSo = (no: string) => navigate(`/sales-orders/${no}`, NAV_STATE);
  return (
    <div className="flex flex-col gap-5">
      {!isHqStaff && (
        <TodoSection
          sectionKey="PURCHASE_APPROVAL"
          focus={focus}
          title="구매 승인"
          icon={ClipboardCheck}
          accent="blue"
          count={purchase.data?.purchaseApprovalCount}
          loading={purchase.isLoading}
          items={purchase.data?.items ?? []}
          onItemClick={goPo}
        />
      )}
      <TodoSection
        sectionKey="RECEIVING_PENDING"
        focus={focus}
        title="입고 처리"
        icon={PackageCheck}
        accent="emerald"
        count={receiving.data?.receivingPendingCount}
        loading={receiving.isLoading}
        items={receiving.data?.items ?? []}
        onItemClick={goPo}
      />
      {!isHqStaff && (
        <TodoSection
          sectionKey="SALES_APPROVAL"
          focus={focus}
          title="판매 승인"
          icon={ShoppingCart}
          accent="violet"
          count={sales.data?.branchApprovalCount}
          loading={sales.isLoading}
          items={sales.data?.items ?? []}
          onItemClick={goSo}
          showBranch
        />
      )}
    </div>
  );
}

// 한 분류 카드 — 컬러 아이콘 + 제목 + 건수 pill + 아이템 리스트.
function TodoSection({
  sectionKey,
  focus,
  title,
  icon: Icon,
  accent,
  count,
  loading,
  items,
  onItemClick,
  showBranch = false,
}: {
  sectionKey: string;
  focus?: string;
  title: string;
  icon: LucideIcon;
  accent: Accent;
  count?: number;
  loading?: boolean;
  items: TodoItem[];
  onItemClick: (requestNo: string) => void;
  showBranch?: boolean;
}) {
  const c = ACCENT[accent];
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, PREVIEW);
  const moreCount = items.length - PREVIEW;
  const highlighted = focus === sectionKey;
  return (
    <section
      id={`todo-${sectionKey}`}
      className={`overflow-hidden rounded-xl border border-border/50 bg-card/40 ${highlighted ? "todo-focus" : ""}`}
    >
      <div className="flex items-center gap-3 border-b border-border/50 px-5 py-3.5">
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${c.icon}`}>
          <Icon className="size-5" />
        </span>
        <h2 className="text-base font-bold">{title}</h2>
        <span
          className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${count ? c.pill : "bg-muted text-muted-foreground"}`}
        >
          {count ?? 0}건
        </span>
      </div>
      {loading ? (
        <div className="px-5 py-12 text-center text-sm text-muted-foreground">불러오는 중…</div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
          <CheckCircle2 className="size-8 text-muted-foreground/25" />
          <p className="text-sm text-muted-foreground">처리할 항목이 없습니다</p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-border/50">
            {shown.map((it) => (
              <TodoRow
                key={it.requestNo}
                it={it}
                showBranch={showBranch}
                onClick={() => onItemClick(it.requestNo)}
              />
            ))}
          </div>
          {moreCount > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="flex w-full items-center justify-center gap-1 border-t border-border/50 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-muted/40"
            >
              {expanded ? "접기" : `+${moreCount}건 더 보기`}
              <ChevronDown
                className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`}
              />
            </button>
          )}
        </>
      )}
    </section>
  );
}

// 아이템 행 — 작업번호(mono)·품목·대기 배지·hover 화살표.
function TodoRow({
  it,
  showBranch,
  onClick,
}: {
  it: TodoItem;
  showBranch: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-muted/40"
    >
      <span className="shrink-0 font-mono text-sm font-semibold">{it.requestNo}</span>
      {showBranch && (
        <span className="shrink-0 text-xs text-muted-foreground">{it.branchName ?? "-"}</span>
      )}
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
        {it.itemSummary}
        {it.quantity != null && (
          <span className="text-muted-foreground/70"> · {it.quantity}개</span>
        )}
      </span>
      {it.waitLabel && (
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${it.isDelayed ? "bg-red-50 text-red-600" : "bg-muted text-muted-foreground"}`}
        >
          {it.waitLabel}
        </span>
      )}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
    </button>
  );
}
