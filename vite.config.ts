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
      "/api": { target: "http://100.64.28.118:8080", changeOrigin: false },
      "/oauth2": { target: "http://100.64.28.118:8080", changeOrigin: false },
      "/login/oauth2": { target: "http://100.64.28.118:8080", changeOrigin: false },
      "/logout": { target: "http://100.64.28.118:8080", changeOrigin: false },
    },
  },
});
