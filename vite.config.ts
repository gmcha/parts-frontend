import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5174,
    proxy: {
      // changeOrigin: false → Host를 localhost:5174로 유지
      // → gateway가 redirect_uri를 localhost:5174 기준으로 생성, 쿠키 same-origin 확보
      "/api": {
        target: "http://100.64.28.118:8080",
        changeOrigin: false,
        // ⚠️ 임시 stopgap — 백엔드(inventory) 고쳐지면 이 블록 통째로 삭제할 것.
        // 근본원인: inventory-backend(8083)만 유일하게 자체 CorsConfig를 들고 있고
        // allowedOrigins에 http://localhost:5173만 박혀 있다(우리 dev는 5174) → 5174 Origin을
        // "Invalid CORS request"로 거부. procurement처럼 CorsConfig를 제거(게이트웨이 위임)하거나
        // 5174를 허용하면 이 우회는 불필요(기존 /api/stocks 포함 전부 삭제 가능).
        // 그때까지만: 인벤토리 경로의 Origin 헤더를 떼서 백엔드가 CORS 요청으로 안 보게 한다.
        // (배포는 same-origin이라 무관 — dev 한정)
        configure: (proxy) => {
          const inventoryPaths = [
            "/api/warehouses",
            "/api/stocks",
            "/api/stock-movements",
            "/api/stock-reconciliations",
          ];
          proxy.on("proxyReq", (proxyReq, req) => {
            if (inventoryPaths.some((p) => req.url?.startsWith(p))) {
              proxyReq.removeHeader("origin");
            }
          });
        },
      },
      "/oauth2": { target: "http://100.64.28.118:8080", changeOrigin: false },
      "/login/oauth2": { target: "http://100.64.28.118:8080", changeOrigin: false },
      "/logout": { target: "http://100.64.28.118:8080", changeOrigin: false },
    },
  },
});
