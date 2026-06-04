import { createBrowserRouter } from "react-router";

import { RootLayout } from "@/components/common/RootLayout";
import { UserListPage } from "@/features/users/pages/UserListPage";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <div>대시보드 (준비 중)</div> },
      { path: "users", element: <UserListPage /> },
    ],
  },
]);
