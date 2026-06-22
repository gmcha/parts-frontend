import { NavLink, Outlet } from "react-router";

import { Button } from "@/components/ui/button";
import { useLogout } from "@/features/auth/api/logout";
import { useSession } from "@/features/auth/api/session";
import { useRole } from "@/features/auth/hooks/useRole";
import { ChatWidget } from "@/features/chat/components/ChatWidget";

// branchOnly 메뉴는 지점(BRANCH_*) 사용자에게만 노출한다.
const menus = [
  { to: "/", label: "대시보드" },
  // [item] items 추가분 (병합 시 충돌 주의)
  { to: "/items", label: "부품 마스터" },
  // [inventory] inventory 추가분 (병합 시 충돌 주의)
  { to: "/warehouses", label: "창고" },
  { to: "/stocks", label: "재고" },
  // [procurement] purchase-orders 추가분 (병합 시 충돌 주의)
  { to: "/purchase-orders", label: "구매 발주" },
  // [procurement] vendors 추가분 (병합 시 충돌 주의)
  { to: "/vendors", label: "공급사" },
  // [sales] sales-orders 추가분 (병합 시 충돌 주의)
  { to: "/sales-orders", label: "지점 주문" },
  { to: "/sales-shipments", label: "지점 출고", branchOnly: true },
  { to: "/users", label: "사용자" },
];

export function RootLayout() {
  const { data: user } = useSession();
  const { isBranch } = useRole();
  const logout = useLogout();

  const visibleMenus = menus.filter((m) => !m.branchOnly || isBranch);

  return (
    <div className="flex h-svh gap-4 p-4">
      <aside className="flex w-60 shrink-0 flex-col overflow-y-auto rounded-xl border border-border/40 bg-card/55 p-4 backdrop-blur-xl">
        <div className="mb-6 px-2 text-lg font-bold">Partsworks</div>
        <nav className="flex flex-col gap-1">
          {visibleMenus.map((m) => (
            <NavLink
              key={m.to}
              to={m.to}
              end={m.to === "/"}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-muted"
                }`
              }
            >
              {m.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto border-t pt-4">
          {user && (
            <NavLink
              to="/mypage"
              className={({ isActive }) =>
                `mb-2 block rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted ${
                  isActive ? "bg-primary/10" : ""
                }`
              }
            >
              <div className="font-medium">{user.name}</div>
              <div className="text-xs text-muted-foreground">
                {user.position ?? "-"} · {user.role}
              </div>
            </NavLink>
          )}
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
          >
            {logout.isPending ? "로그아웃 중…" : "로그아웃"}
          </Button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto rounded-xl border border-border/40 bg-card/55 p-8 backdrop-blur-xl">
        <Outlet />
      </main>
      <ChatWidget />
    </div>
  );
}
