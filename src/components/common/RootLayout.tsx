import {
  Boxes,
  Building2,
  ChevronDown,
  ClipboardList,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  type LucideIcon,
  PanelLeft,
  ShoppingCart,
  Store,
  User,
  Users,
  Warehouse,
  Wrench,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";

import { Logo } from "@/components/common/Logo";
import { useLogout } from "@/features/auth/api/logout";
import { useSession } from "@/features/auth/api/session";
import { useRole } from "@/features/auth/hooks/useRole";
import { ChatDockLayout } from "@/features/chat/components/ChatDockLayout";
import { USER_ROLE_LABEL } from "@/features/users/schemas/user";

// branchOnly: 지점(BRANCH_*)만, hqOnly: 본사(비-지점)만, adminOnly: 관리자(ADMIN)만, managerOnly: 지점/본사 매니저만 노출.
// children이 있으면 펼침(아코디언) 부모 — 부모는 to 없이 라벨만, 클릭 시 하위 토글.
// icon: 최상위 항목 아이콘 — 펼침(아이콘+라벨)·접힘(아이콘만+hover 플라이아웃)에서 사용.
interface MenuItem {
  to?: string;
  label: string;
  // 지점(BRANCH_*) 사용자에게는 label 대신 이 값을 보여준다(같은 경로가 역할별로 다른 화면일 때).
  branchLabel?: string;
  icon?: LucideIcon;
  branchOnly?: boolean;
  hqOnly?: boolean;
  adminOnly?: boolean;
  managerOnly?: boolean;
  children?: MenuItem[];
}

interface MenuSection {
  key: string;
  title?: string; // 없으면 라벨 없는 그룹(최상단 대시보드)
  items: MenuItem[];
}

// 데이터 성격으로 그룹화: 개요 / 업무(트랜잭션) / 공통 정보(마스터) / 관리.
// 구매·판매 메뉴는 라벨 동일, 가리키는 화면은 역할별로 다르다(HQ=PO/SO관리, BRANCH=SO/출고).
const sections: MenuSection[] = [
  { key: "home", items: [{ to: "/", label: "대시보드", icon: LayoutDashboard }] },
  {
    key: "my",
    title: "MY",
    // 개인 영역 — 나의 할 일·작업 이력.
    items: [
      { to: "/mypage/todos", label: "나의 할 일", icon: ListChecks },
      { to: "/mypage/activities", label: "나의 작업 이력", icon: History },
    ],
  },
  {
    key: "work",
    title: "업무",
    items: [
      {
        label: "재고 관리",
        icon: Boxes,
        children: [
          { to: "/stocks", label: "재고 목록" },
          { to: "/stock-movements", label: "재고 이력" },
        ],
      },
      {
        label: "구매 관리",
        icon: ShoppingCart,
        children: [
          { to: "/purchase-orders", label: "구매 요청 현황" },
          { to: "/purchase-orders/new", label: "구매 요청 접수" },
        ],
      },
      {
        label: "판매 관리",
        icon: Store,
        children: [{ to: "/sales-orders", label: "판매 요청 현황", branchLabel: "지점 출고" }],
      },
      {
        label: "지점 관리",
        icon: ClipboardList,
        managerOnly: true,
        children: [{ to: "/branch-activities", label: "지점 작업 이력" }],
      },
    ],
  },
  {
    key: "master",
    title: "공통 정보",
    items: [
      {
        label: "부품 마스터",
        icon: Wrench,
        children: [
          { to: "/items", label: "부품 목록" },
          { to: "/items/new", label: "부품 추가", hqOnly: true },
        ],
      },
      {
        label: "공급사 마스터",
        icon: Building2,
        hqOnly: true,
        children: [
          { to: "/vendors", label: "공급사 목록", hqOnly: true },
          { to: "/vendors/new", label: "공급사 추가", hqOnly: true },
        ],
      },
      {
        label: "창고 마스터",
        icon: Warehouse,
        children: [
          { to: "/warehouses", label: "창고 목록" },
          { to: "/warehouses/new", label: "창고 추가", hqOnly: true },
        ],
      },
    ],
  },
  {
    key: "admin",
    title: "관리",
    items: [
      {
        label: "사용자",
        icon: Users,
        adminOnly: true,
        children: [
          { to: "/users", label: "사용자 목록" },
          { to: "/users/new", label: "사용자 등록" },
        ],
      },
    ],
  },
];

export function RootLayout() {
  const { data: user } = useSession();
  const { isBranch, isHq, isAdmin, isManager } = useRole();
  const logout = useLogout();
  const [navOpen, setNavOpen] = useState(true);
  const collapsed = !navOpen;

  const visibleSections = sections
    .map((s) => ({
      ...s,
      items: s.items.filter(
        (m) =>
          (!m.branchOnly || isBranch) &&
          (!m.hqOnly || isHq) &&
          (!m.adminOnly || isAdmin) &&
          (!m.managerOnly || isManager || isAdmin),
      ),
    }))
    .filter((s) => s.items.length > 0);

  return (
    <div className="flex h-svh gap-4 p-4">
      <aside
        className={`relative z-30 flex shrink-0 flex-col gap-4 rounded-xl border border-border bg-card/55 px-2 py-3 backdrop-blur-xl transition-[width] duration-200 ${
          navOpen ? "w-60" : "w-14"
        }`}
      >
        {/* 헤더 — 펼침: 로고+접기, 접힘: 열기 토글만 */}
        <div className="flex items-center justify-between gap-2 px-1">
          {navOpen && (
            <NavLink
              to="/"
              end
              aria-label="홈으로"
              className="flex items-center gap-2 transition-opacity hover:opacity-80"
            >
              <Logo className="h-6 w-auto" />
              <span className="text-sm font-bold leading-tight tracking-tight">HYUNDAI PARTS</span>
            </NavLink>
          )}
          <button
            type="button"
            title={navOpen ? "사이드바 접기" : "사이드바 열기"}
            aria-label={navOpen ? "사이드바 접기" : "사이드바 열기"}
            onClick={() => setNavOpen((v) => !v)}
            className={`rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${
              navOpen ? "" : "mx-auto"
            }`}
          >
            <PanelLeft className="size-4" />
          </button>
        </div>

        {/* 메뉴 — 접힘은 아이콘 레일(hover 플라이아웃), 펼침은 아이콘+라벨 아코디언 */}
        <nav
          className={`flex min-h-0 flex-1 flex-col ${
            collapsed ? "gap-1 overflow-visible" : "gap-4 overflow-y-auto"
          }`}
        >
          {visibleSections.map((section) =>
            collapsed ? (
              <div key={section.key} className="flex flex-col gap-0.5">
                {section.title && (
                  <div className="flex h-4 items-center justify-center">
                    <div className="h-px w-6 bg-border/50" />
                  </div>
                )}
                {section.items.map((m) => (
                  <CollapsedItem
                    key={m.to ?? m.label}
                    item={m}
                    isBranch={isBranch}
                    isAdmin={isAdmin}
                  />
                ))}
              </div>
            ) : (
              <div key={section.key} className="flex flex-col gap-1">
                {section.title && (
                  <div className="px-3 pb-1 text-[15px] font-bold tracking-wide text-muted-foreground/80">
                    {section.title}
                  </div>
                )}
                {section.items.map((m) =>
                  m.children ? (
                    <MenuGroup key={m.label} item={m} isBranch={isBranch} isAdmin={isAdmin} />
                  ) : (
                    <NavLeaf key={m.to} item={m} />
                  ),
                )}
              </div>
            ),
          )}
        </nav>

        {/* 하단 계정 — 펼침: 프로필+로그아웃 행, 접힘: 아바타+로그아웃 세로 */}
        <div
          className={`mt-2 shrink-0 border-t pt-3 ${
            navOpen ? "flex items-center gap-2" : "flex flex-col items-center gap-1"
          }`}
        >
          {user && (
            <NavLink
              to="/mypage"
              end
              title="마이페이지"
              className={({ isActive }) =>
                navOpen
                  ? `flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1.5 pl-1 pr-2 text-sm transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/75 hover:bg-muted hover:text-foreground"
                    }`
                  : `flex size-8 items-center justify-center rounded-full transition-colors ${
                      isActive
                        ? "bg-primary/15 text-primary"
                        : "bg-primary/10 text-primary hover:bg-primary/20"
                    }`
              }
            >
              {/* 사람 아이콘 아바타 — 프로필/마이페이지 진입임을 직관적으로 */}
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="size-4" />
              </span>
              {navOpen && (
                <div className="min-w-0">
                  <div className="truncate font-medium">{user.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {USER_ROLE_LABEL[user.role as keyof typeof USER_ROLE_LABEL] ?? user.role}
                    {user.position ? ` · ${user.position}` : ""}
                  </div>
                </div>
              )}
            </NavLink>
          )}
          {/* 아이콘만 — hover 시 title 툴팁 */}
          <button
            type="button"
            title="로그아웃"
            aria-label="로그아웃"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>
      <ChatDockLayout>
        <Outlet />
      </ChatDockLayout>
    </div>
  );
}

// 단말 메뉴 링크 공통 스타일(펼침). nested(하위) 항목은 아이콘 폭만큼 들여써 라벨 정렬.
function leafClass(isActive: boolean, nested = false) {
  return `flex items-center gap-2.5 rounded-lg py-2 text-sm font-medium transition-colors ${
    nested ? "pl-[2.375rem] pr-3" : "px-3"
  } ${
    isActive
      ? "bg-primary/10 text-primary"
      : "text-foreground/75 hover:bg-muted hover:text-foreground"
  }`;
}

// 펼침 단말 링크 — 아이콘 + 라벨. active를 명시로 받으면 그걸 쓰고, 없으면 NavLink 기본 매칭.
function NavLeaf({
  item,
  nested = false,
  active,
}: {
  item: MenuItem;
  nested?: boolean;
  active?: boolean;
}) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to!}
      end={item.to === "/"}
      className={({ isActive }) => leafClass(active ?? isActive, nested)}
    >
      {Icon && <Icon className="size-4 shrink-0" />}
      {item.label}
    </NavLink>
  );
}

/**
 * 현재 경로가 to에 매칭되는 길이(긴 prefix일수록 우선). 미매칭은 -1.
 * /purchase-orders 와 /purchase-orders/new 처럼 한쪽이 다른쪽 prefix면
 * 최장 매칭만 active로 잡아 둘 다 켜지는 문제를 막는다.
 */
function matchLen(pathname: string, to?: string): number {
  if (!to) return -1;
  if (pathname === to) return to.length;
  const base = to.endsWith("/") ? to : to + "/";
  return pathname.startsWith(base) ? to.length : -1;
}

// "/"는 모든 경로의 prefix라 별도 처리(정확 매칭만 active).
function leafActive(pathname: string, to?: string): boolean {
  if (to === "/") return pathname === "/";
  return matchLen(pathname, to) >= 0;
}

// 펼침(아코디언) 부모 — 하위 라우트에 들어와 있으면 기본 펼침. 클릭으로 토글.
function MenuGroup({
  item,
  isBranch,
  isAdmin,
}: {
  item: MenuItem;
  isBranch: boolean;
  isAdmin: boolean;
}) {
  const { pathname } = useLocation();
  const Icon = item.icon;
  const children = (item.children ?? []).filter(
    (c) => (!c.branchOnly || isBranch) && (!c.adminOnly || isAdmin) && (!c.hqOnly || !isBranch),
  );
  // 최장 매칭 하위 1개만 active.
  let activeTo: string | undefined;
  let bestLen = -1;
  for (const c of children) {
    const len = matchLen(pathname, c.to);
    if (len > bestLen) {
      bestLen = len;
      activeTo = c.to;
    }
  }
  const [open, setOpen] = useState(bestLen >= 0);
  // 다른 화면에서 이 그룹의 하위 라우트로 이동하면 자동으로 펼친다.
  // effect 대신 렌더 중 이전 매칭과 비교(React 권장)해 활성 전환 시점에만 펼친다.
  const [prevBest, setPrevBest] = useState(bestLen);
  if (bestLen !== prevBest) {
    setPrevBest(bestLen);
    if (bestLen >= 0) setOpen(true);
  }
  // 펼칠 때 사이드바(overflow-y-auto nav)를 이 그룹으로 스크롤해 하위 항목까지 보이게.
  const groupRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) groupRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [open]);
  if (children.length === 0) return null;
  const headerActive = bestLen >= 0;

  return (
    <div ref={groupRef} className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${leafClass(headerActive)} justify-between`}
      >
        <span className="flex items-center gap-2.5">
          {Icon && <Icon className="size-4 shrink-0" />}
          {item.label}
        </span>
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open &&
        children.map((c) => (
          <NavLeaf
            key={c.to}
            item={isBranch && c.branchLabel ? { ...c, label: c.branchLabel } : c}
            nested
            active={c.to === activeTo}
          />
        ))}
    </div>
  );
}

// 접힘 레일 항목 — 아이콘만. hover 시 오른쪽으로 플라이아웃(단말=라벨, 그룹=하위 목록).
// 아이콘 클릭은 단말/그룹 모두 첫 라우트로 이동(그룹은 첫 하위).
function CollapsedItem({
  item,
  isBranch,
  isAdmin,
}: {
  item: MenuItem;
  isBranch: boolean;
  isAdmin: boolean;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const Icon = item.icon;
  const isGroup = !!item.children;
  const children = (item.children ?? []).filter(
    (c) => (!c.branchOnly || isBranch) && (!c.adminOnly || isAdmin) && (!c.hqOnly || !isBranch),
  );
  const targetTo = isGroup ? children[0]?.to : item.to;
  const active = isGroup
    ? children.some((c) => leafActive(pathname, c.to))
    : leafActive(pathname, item.to);

  return (
    <div className="group relative flex justify-center">
      <button
        type="button"
        title={item.label}
        aria-label={item.label}
        onClick={() => targetTo && navigate(targetTo)}
        className={`flex size-10 items-center justify-center rounded-lg transition-colors ${
          active
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        {Icon && <Icon className="size-5" />}
      </button>
      {/* 플라이아웃 — pl-2가 아이콘과 패널을 잇는 hover 브리지(끊김 방지) */}
      <div className="absolute left-full top-0 z-50 hidden min-w-44 pl-2 group-hover:block">
        <div className="rounded-lg border border-border/60 bg-popover p-1 text-popover-foreground shadow-lg">
          {isGroup ? (
            <>
              <div className="px-2.5 py-1.5 text-xs font-semibold text-muted-foreground">
                {item.label}
              </div>
              {children.map((c) => (
                <NavLink
                  key={c.to}
                  to={c.to!}
                  className={({ isActive }) =>
                    `block rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                      isActive ? "bg-primary/10 text-primary" : "text-foreground/80 hover:bg-muted"
                    }`
                  }
                >
                  {isBranch && c.branchLabel ? c.branchLabel : c.label}
                </NavLink>
              ))}
            </>
          ) : (
            <NavLink
              to={item.to!}
              end={item.to === "/"}
              className={({ isActive }) =>
                `block rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                  isActive ? "bg-primary/10 text-primary" : "text-foreground/80 hover:bg-muted"
                }`
              }
            >
              {item.label}
            </NavLink>
          )}
        </div>
      </div>
    </div>
  );
}
