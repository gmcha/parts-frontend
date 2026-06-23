import { createBrowserRouter } from "react-router";

import { RootLayout } from "@/components/common/RootLayout";
import { RequireAuth } from "@/features/auth/components/RequireAuth";
import { DashboardHome } from "@/features/dashboard/pages/DashboardHome";
// [inventory] inventory 추가분 (병합 시 충돌 주의)
import { MovementHistoryPage } from "@/features/inventory/pages/MovementHistoryPage";
import { StockListPage } from "@/features/inventory/pages/StockListPage";
import { WarehouseDetailPage } from "@/features/inventory/pages/WarehouseDetailPage";
import { WarehouseListPage } from "@/features/inventory/pages/WarehouseListPage";
// [item] items 추가분 (병합 시 충돌 주의)
import { ItemMasterPage } from "@/features/items/pages/ItemMasterPage";
import { MyPage } from "@/features/mypage/pages/MyPage";
// [procurement] purchase-orders 추가분 (병합 시 충돌 주의)
import { OrderCreatePage } from "@/features/purchase-orders/pages/OrderCreatePage";
import { OrderDetailPage } from "@/features/purchase-orders/pages/OrderDetailPage";
import { OrderEditPage } from "@/features/purchase-orders/pages/OrderEditPage";
import { OrderListPage } from "@/features/purchase-orders/pages/OrderListPage";
import { ReplenishWorklistPage } from "@/features/purchase-orders/pages/ReplenishWorklistPage";
// [sales] sales-orders 추가분 (병합 시 충돌 주의)
import { BranchShipmentPage } from "@/features/sales-orders/pages/BranchShipmentPage";
import { SalesOrderCreatePage } from "@/features/sales-orders/pages/SalesOrderCreatePage";
import { SalesOrderDetailPage } from "@/features/sales-orders/pages/SalesOrderDetailPage";
import { SalesOrderEditPage } from "@/features/sales-orders/pages/SalesOrderEditPage";
import { SalesOrderListPage } from "@/features/sales-orders/pages/SalesOrderListPage";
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
          { index: true, element: <DashboardHome /> },
          { path: "mypage", element: <MyPage /> },
          // [item] items 추가분 (병합 시 충돌 주의)
          { path: "items", element: <ItemMasterPage /> },
          // [inventory] inventory 추가분 (병합 시 충돌 주의)
          { path: "warehouses", element: <WarehouseListPage /> },
          { path: "warehouses/:code", element: <WarehouseDetailPage /> },
          { path: "stocks", element: <StockListPage /> },
          { path: "stock-movements", element: <MovementHistoryPage /> },
          { path: "users", element: <UserListPage /> },
          // [procurement] vendors 추가분 (병합 시 충돌 주의)
          { path: "vendors", element: <VendorListPage /> },
          { path: "vendors/:vendorCode", element: <VendorDetailPage /> },
          // [procurement] purchase-orders 추가분 (병합 시 충돌 주의)
          { path: "purchase-orders", element: <OrderListPage /> },
          { path: "purchase-orders/replenish", element: <ReplenishWorklistPage /> },
          { path: "purchase-orders/new", element: <OrderCreatePage /> },
          { path: "purchase-orders/:id", element: <OrderDetailPage /> },
          { path: "purchase-orders/:id/edit", element: <OrderEditPage /> },
          // [sales] sales-orders 추가분 (병합 시 충돌 주의)
          { path: "sales-orders", element: <SalesOrderListPage /> },
          { path: "sales-shipments", element: <BranchShipmentPage /> },
          { path: "sales-orders/new", element: <SalesOrderCreatePage /> },
          { path: "sales-orders/:soNumber", element: <SalesOrderDetailPage /> },
          { path: "sales-orders/:soNumber/edit", element: <SalesOrderEditPage /> },
        ],
      },
    ],
  },
]);
