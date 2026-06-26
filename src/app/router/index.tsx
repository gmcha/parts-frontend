import { createBrowserRouter } from "react-router";

import { RootLayout } from "@/components/common/RootLayout";
import { RequireAdmin } from "@/features/auth/components/RequireAdmin";
import { RequireAuth } from "@/features/auth/components/RequireAuth";
import { RequireManager } from "@/features/auth/components/RequireManager";
import { DashboardHome } from "@/features/dashboard/pages/DashboardHome";
// [inventory] inventory 추가분 (병합 시 충돌 주의)
import { MovementHistoryPage } from "@/features/inventory/pages/MovementHistoryPage";
import { StockListPage } from "@/features/inventory/pages/StockListPage";
import { WarehouseCreatePage } from "@/features/inventory/pages/WarehouseCreatePage";
import { WarehouseDetailPage } from "@/features/inventory/pages/WarehouseDetailPage";
import { WarehouseListPage } from "@/features/inventory/pages/WarehouseListPage";
// [item] items 추가분 (병합 시 충돌 주의)
import { ItemCreatePage } from "@/features/items/pages/ItemCreatePage";
import { ItemMasterPage } from "@/features/items/pages/ItemMasterPage";
import { BranchActivityHistoryPage } from "@/features/mypage/pages/BranchActivityHistoryPage";
import { MyActivityDetailPage } from "@/features/mypage/pages/MyActivityDetailPage";
import { MyActivityHistoryPage } from "@/features/mypage/pages/MyActivityHistoryPage";
import { MyPage } from "@/features/mypage/pages/MyPage";
import { MyTodoPage } from "@/features/mypage/pages/MyTodoPage";
// [procurement] purchase-orders 추가분 (병합 시 충돌 주의)
import { OrderDetailPage } from "@/features/purchase-orders/pages/OrderDetailPage";
import { OrderEditPage } from "@/features/purchase-orders/pages/OrderEditPage";
import { PurchaseRequestIntakePage } from "@/features/purchase-orders/pages/PurchaseRequestIntakePage";
import { PurchaseRequestStatusPage } from "@/features/purchase-orders/pages/PurchaseRequestStatusPage";
import { ReplenishWorklistPage } from "@/features/purchase-orders/pages/ReplenishWorklistPage";
// [sales] sales-orders 추가분 (병합 시 충돌 주의)
import { SalesOrderCreatePage } from "@/features/sales-orders/pages/SalesOrderCreatePage";
import { SalesOrderDetailPage } from "@/features/sales-orders/pages/SalesOrderDetailPage";
import { SalesOrderEditPage } from "@/features/sales-orders/pages/SalesOrderEditPage";
import { SalesOrderListPage } from "@/features/sales-orders/pages/SalesOrderListPage";
import { UserCreatePage } from "@/features/users/pages/UserCreatePage";
import { UserListPage } from "@/features/users/pages/UserListPage";
// [procurement] vendors 추가분 (병합 시 충돌 주의)
import { VendorCreatePage } from "@/features/vendors/pages/VendorCreatePage";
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
          { path: "mypage/activities", element: <MyActivityHistoryPage /> },
          { path: "mypage/activities/detail", element: <MyActivityDetailPage /> },
          { path: "mypage/todos", element: <MyTodoPage /> },
          // [item] items 추가분 (병합 시 충돌 주의)
          { path: "items", element: <ItemMasterPage /> },
          { path: "items/new", element: <ItemCreatePage /> },
          // [inventory] inventory 추가분 (병합 시 충돌 주의)
          { path: "warehouses", element: <WarehouseListPage /> },
          { path: "warehouses/new", element: <WarehouseCreatePage /> },
          { path: "warehouses/:code", element: <WarehouseDetailPage /> },
          { path: "stocks", element: <StockListPage /> },
          { path: "stock-movements", element: <MovementHistoryPage /> },
          // 사용자 관리 = 관리자 전용 (URL 직접 접근도 가드)
          {
            element: <RequireAdmin />,
            children: [
              { path: "users", element: <UserListPage /> },
              { path: "users/new", element: <UserCreatePage /> },
            ],
          },
          // 소속 작업 이력 = 지점/본사 매니저 전용 (URL 직접 접근도 가드)
          {
            element: <RequireManager />,
            children: [{ path: "branch-activities", element: <BranchActivityHistoryPage /> }],
          },
          // [procurement] vendors 추가분 (병합 시 충돌 주의)
          { path: "vendors", element: <VendorListPage /> },
          { path: "vendors/new", element: <VendorCreatePage /> },
          { path: "vendors/:vendorCode", element: <VendorDetailPage /> },
          // [procurement] purchase-orders 추가분 (병합 시 충돌 주의)
          { path: "purchase-orders", element: <PurchaseRequestStatusPage /> },
          { path: "purchase-orders/replenish", element: <ReplenishWorklistPage /> },
          { path: "purchase-orders/new", element: <PurchaseRequestIntakePage /> },
          // 지점 구매 요청(SO) 상세/수정 — 사이드바 "구매 관리" 유지를 위해 purchase-orders 하위로.
          { path: "purchase-orders/requests/:soNumber", element: <SalesOrderDetailPage /> },
          { path: "purchase-orders/requests/:soNumber/edit", element: <SalesOrderEditPage /> },
          { path: "purchase-orders/:id", element: <OrderDetailPage /> },
          { path: "purchase-orders/:id/edit", element: <OrderEditPage /> },
          // [sales] sales-orders 추가분 (병합 시 충돌 주의)
          { path: "sales-orders", element: <SalesOrderListPage /> },
          { path: "sales-orders/new", element: <SalesOrderCreatePage /> },
          { path: "sales-orders/:soNumber", element: <SalesOrderDetailPage /> },
          { path: "sales-orders/:soNumber/edit", element: <SalesOrderEditPage /> },
        ],
      },
    ],
  },
]);
