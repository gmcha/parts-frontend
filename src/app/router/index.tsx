import { createBrowserRouter } from "react-router";

import { RootLayout } from "@/components/common/RootLayout";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [{ index: true, element: <div>대시보드 (준비 중)</div> }],
  },
]);
