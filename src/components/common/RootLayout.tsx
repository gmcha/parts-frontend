import { NavLink, Outlet } from "react-router";

import { ChatWidget } from "@/features/chat/components/ChatWidget";

const menus = [
  { to: "/", label: "대시보드" },
  // [procurement] purchase-orders 추가분 (병합 시 충돌 주의)
  { to: "/purchase-orders", label: "구매 발주" },
  // [procurement] vendors 추가분 (병합 시 충돌 주의)
  { to: "/vendors", label: "공급사" },
  { to: "/users", label: "사용자" },
];

export function RootLayout() {
  return (
    <div className="flex min-h-svh">
      <aside className="w-60 shrink-0 border-r bg-muted/30 p-4">
        <div className="mb-6 px-2 text-lg font-bold">Partsworks</div>
        <nav className="flex flex-col gap-1">
          {menus.map((m) => (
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
      </aside>
      <main className="flex-1 p-8">
        <Outlet />
      </main>
      <ChatWidget />
    </div>
  );
}
