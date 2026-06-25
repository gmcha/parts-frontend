import { ChevronDown, LogOut, PanelLeft, User } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";

import { Logo } from "@/components/common/Logo";
import { useLogout } from "@/features/auth/api/logout";
import { useSession } from "@/features/auth/api/session";
import { useRole } from "@/features/auth/hooks/useRole";
import { ChatDockLayout } from "@/features/chat/components/ChatDockLayout";
import { USER_ROLE_LABEL } from "@/features/users/schemas/user";

// branchOnly: 지점(BRANCH_*)만, hqOnly: 본사(비-지점)만, adminOnly: 관리자(ADMIN)만 노출.
// children이 있으면 펼침(아코디언) 부모 — 부모는 to 없이 라벨만, 클릭 시 하위 토글.
interface MenuItem {
  to?: string;
  label: string;
  branchOnly?: boolean;
  hqOnly?: boolean;
  adminOnly?: boolean;
  children?: MenuItem[];
}

interface MenuSection {
  title?: string; // 없으면 라벨 없는 그룹(최상단 대시보드)
  items: MenuItem[];
}

// 데이터 성격으로 그룹화: 개요 / 업무(트랜잭션) / 공통 정보(마스터) / 관리.
// 구매·판매 메뉴는 라벨 동일, 가리키는 화면은 역할별로 다르다(HQ=PO/SO관리, BRANCH=SO/출고).
const sections: MenuSection[] = [
  { items: [{ to: "/", label: "대시보드" }] },
  {
    title: "MY",
    // 개인 영역 — 나의 할 일·작업 이력.
    items: [
      { to: "/mypage/todos", label: "나의 할 일" },
      { to: "/mypage/activities", label: "나의 작업 이력" },
    ],
  },
  {
    title: "업무",
    items: [
      { to: "/stocks", label: "재고 관리" },
      {
        label: "구매 관리",
        children: [
          { to: "/purchase-orders", label: "구매 요청 현황" },
          { to: "/purchase-orders/new", label: "구매 요청 접수" },
        ],
      },
      { to: "/sales-orders", label: "판매 관리" },
    ],
  },
  {
    title: "공통 정보",
    items: [
      {
        label: "부품 마스터",
        children: [
          { to: "/items", label: "부품 목록" },
          { to: "/items/new", label: "부품 추가", hqOnly: true },
        ],
      },
      {
        label: "공급사 마스터",
        hqOnly: true,
        children: [
          { to: "/vendors", label: "공급사 목록", hqOnly: true },
          { to: "/vendors/new", label: "공급사 추가", hqOnly: true },
        ],
      },
      {
        label: "창고 마스터",
        children: [
          { to: "/warehouses", label: "창고 목록" },
          { to: "/warehouses/new", label: "창고 추가", hqOnly: true },
        ],
      },
    ],
  },
  {
    title: "관리",
    items: [
      {
        label: "사용자",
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
  const { isBranch, isHq, isAdmin } = useRole();
  const logout = useLogout();
  const [navOpen, setNavOpen] = useState(true);

  return (
    <div className="flex h-svh gap-4 p-4">
      {!navOpen && (
        <aside className="flex w-12 shrink-0 flex-col items-center rounded-xl border border-border/40 bg-card/55 py-3 backdrop-blur-xl">
          <button
            type="button"
            title="사이드바 열기"
            aria-label="사이드바 열기"
            onClick={() => setNavOpen(true)}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <PanelLeft className="size-4" />
          </button>
          {/* 하단 계정 영역 — 접힘 상태에서도 위·아래 균형 (마이페이지·로그아웃) */}
          <div className="mt-auto flex flex-col items-center gap-1">
            {user && (
              <NavLink
                to="/mypage"
                end
                title="마이페이지"
                className={({ isActive }) =>
                  `flex size-8 items-center justify-center rounded-full transition-colors ${
                    isActive
                      ? "bg-primary/15 text-primary"
                      : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`
                }
              >
                <User className="size-4" />
              </NavLink>
            )}
            <button
              type="button"
              title="로그아웃"
              aria-label="로그아웃"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </aside>
      )}
      {navOpen && (
        <aside className="flex w-60 shrink-0 flex-col overflow-hidden rounded-xl border border-border/40 bg-card/55 p-4 backdrop-blur-xl">
          <div className="mb-8 flex items-center justify-between">
            <NavLink
              to="/"
              end
              aria-label="홈으로"
              className="flex items-center gap-2 transition-opacity hover:opacity-80"
            >
              <Logo className="h-6 w-auto" />
              <span className="text-sm font-bold leading-tight tracking-tight">HYUNDAI PARTS</span>
            </NavLink>
            <button
              type="button"
              title="사이드바 접기"
              aria-label="사이드바 접기"
              onClick={() => setNavOpen(false)}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <PanelLeft className="size-4" />
            </button>
          </div>
          {/* nav만 스크롤(min-h-0 필수), 프로필·로그아웃은 하단 고정 */}
          <nav className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
            {sections.map((section, i) => {
              const items = section.items.filter(
                (m) =>
                  (!m.branchOnly || isBranch) && (!m.hqOnly || isHq) && (!m.adminOnly || isAdmin),
              );
              if (items.length === 0) return null;
              return (
                <div key={section.title ?? i} className="flex flex-col gap-1">
                  {/* 그룹 라벨: 정적 구분용. 항목보다 작고 흐려서 클릭 대상이 아님을 드러낸다. */}
                  {section.title && (
                    <div className="px-3 pb-1 text-[13px] tracking-wide text-muted-foreground/70">
                      {section.title}
                    </div>
                  )}
                  {items.map((m) =>
                    m.children ? (
                      <MenuGroup key={m.label} item={m} isBranch={isBranch} isAdmin={isAdmin} />
                    ) : (
                      <NavLeaf key={m.to} item={m} />
                    ),
                  )}
                </div>
              );
            })}
          </nav>

          <div className="mt-4 flex shrink-0 items-center gap-2 border-t pt-4">
            {user && (
              <NavLink
                to="/mypage"
                end
                title="마이페이지"
                className={({ isActive }) =>
                  `flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1.5 pl-1 pr-2 text-sm transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-foreground/75 hover:bg-muted hover:text-foreground"
                  }`
                }
              >
                {/* 사람 아이콘 아바타 — 프로필/마이페이지 진입임을 직관적으로 */}
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <User className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="truncate font-medium">{user.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {USER_ROLE_LABEL[user.role as keyof typeof USER_ROLE_LABEL] ?? user.role}
                    {user.position ? ` · ${user.position}` : ""}
                  </div>
                </div>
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
      )}
      <ChatDockLayout>
        <Outlet />
      </ChatDockLayout>
    </div>
  );
}

// 단말 메뉴 링크 공통 스타일. nested(하위) 항목은 들여쓰기.
function leafClass(isActive: boolean, nested = false) {
  return `rounded-lg py-2 text-sm font-medium transition-colors ${nested ? "pl-9 pr-3" : "px-3"} ${
    isActive
      ? "bg-primary/10 text-primary"
      : "text-foreground/75 hover:bg-muted hover:text-foreground"
  }`;
}

// active를 명시로 받으면 그걸 쓰고(그룹 하위), 없으면 NavLink 기본 매칭(최상위 항목).
function NavLeaf({
  item,
  nested = false,
  active,
}: {
  item: MenuItem;
  nested?: boolean;
  active?: boolean;
}) {
  return (
    <NavLink
      to={item.to!}
      end={item.to === "/"}
      className={({ isActive }) => leafClass(active ?? isActive, nested)}
    >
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
  if (children.length === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-foreground/75 transition-colors hover:bg-muted hover:text-foreground"
      >
        {item.label}
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open &&
        children.map((c) => <NavLeaf key={c.to} item={c} nested active={c.to === activeTo} />)}
    </div>
  );
}
