import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

import { siteData } from "./plugins/siteData.ts";
import { sitemap } from "./plugins/sitemap.ts";

export default defineConfig({
  plugins: [vue(), siteData(), sitemap()],
  // Not `public`: the repository ignores `apps/*/public`, which the 1.x site generates.
  publicDir: "static",
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { host: "127.0.0.1", port: 4720, strictPort: true },
  preview: { host: "127.0.0.1", port: 4721, strictPort: true },
  css: {
    preprocessorOptions: {
      scss: { loadPaths: [fileURLToPath(new URL("../../node_modules", import.meta.url))] },
    },
  },
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.ts", "plugins/**/*.test.ts"],
  },
});
