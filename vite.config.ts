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
        // Inventory(stocks) 서비스는 CORS 미설정이라 localhost Origin이 붙은 요청을
        // "Invalid CORS request"로 거부한다(출고 POST만 해당). dev 프록시에서 그 경로만
        // Origin 헤더를 떼면 백엔드가 CORS 요청으로 취급하지 않아 통과한다.
        // (배포 환경은 same-origin이라 무관 — dev 한정 우회)
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyReq, req) => {
            if (req.url?.startsWith("/api/stocks")) {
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
