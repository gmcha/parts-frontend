import "./index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import { AppProviders } from "./app/providers/AppProviders.tsx";
import { router } from "./app/router/index.tsx";
import { logoutIfPasswordChanged } from "./features/auth/api/logout.ts";

// 비번 변경 흐름에서 복귀했으면 렌더 전에 강제 로그아웃(새 비번 재로그인). 평소엔 무동작.
logoutIfPasswordChanged();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
