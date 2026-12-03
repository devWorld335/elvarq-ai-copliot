import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Dev server forwards /api to the VPS backend. Set API_TARGET to point at a different backend.
const API_TARGET = process.env.API_TARGET ?? "https://copilot.45.61.176.188.sslip.io";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 7731,
    host: "127.0.0.1",
    strictPort: true,
    proxy: {
      "/api": {
        target: API_TARGET,
        changeOrigin: true,
        secure: true,
      },
    },
  },
  preview: {
    port: 7731,
    host: "127.0.0.1",
    strictPort: true,
  },
});
