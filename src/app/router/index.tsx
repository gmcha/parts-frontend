import { createBrowserRouter } from "react-router";

import { RootLayout } from "@/components/common/RootLayout";
import { RequireAuth } from "@/features/auth/components/RequireAuth";
// [item] parts 추가분 (병합 시 충돌 주의)
import { PartMasterPage } from "@/features/parts/pages/PartMasterPage";
// [procurement] purchase-orders 추가분 (병합 시 충돌 주의)
import { OrderCreatePage } from "@/features/purchase-orders/pages/OrderCreatePage";
import { OrderDetailPage } from "@/features/purchase-orders/pages/OrderDetailPage";
import { OrderEditPage } from "@/features/purchase-orders/pages/OrderEditPage";
import { OrderListPage } from "@/features/purchase-orders/pages/OrderListPage";
import { UserListPage } from "@/features/users/pages/UserListPage";
// [procurement] vendors 추가분 (병합 시 충돌 주의)
import { VendorDetailPage } from "@/features/vendors/pages/VendorDetailPage";
import { VendorListPage } from "@/features/vendors/pages/VendorListPage";

export const router = createBrowserRouter([
  {
    // 인증 가드 — 로그인 안 된 유저는 아래 모든 라우트 접근 불가 (Keycloak으로 리다이렉트)
    element: <RequireAuth />,
    children: [
      {
        element: <RootLayout />,
        children: [
          { index: true, element: <div>대시보드 (준비 중)</div> },
          // [item] parts 추가분 (병합 시 충돌 주의)
          { path: "parts", element: <PartMasterPage /> },
          { path: "users", element: <UserListPage /> },
          // [procurement] vendors 추가분 (병합 시 충돌 주의)
          { path: "vendors", element: <VendorListPage /> },
          { path: "vendors/:vendorCode", element: <VendorDetailPage /> },
          // [procurement] purchase-orders 추가분 (병합 시 충돌 주의)
          { path: "purchase-orders", element: <OrderListPage /> },
          { path: "purchase-orders/new", element: <OrderCreatePage /> },
          { path: "purchase-orders/:id", element: <OrderDetailPage /> },
          { path: "purchase-orders/:id/edit", element: <OrderEditPage /> },
        ],
      },
    ],
  },
]);
