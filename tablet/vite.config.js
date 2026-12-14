import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/app/",
  build: { outDir: "../server/public/app", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:3200" } },
});
