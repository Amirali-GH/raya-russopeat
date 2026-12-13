import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import sitemap from "@astrojs/sitemap";

const site = process.env.SITE_URL || "https://rusopeat.example";

export default defineConfig({
  site,
  output: "server",
  adapter: node({ mode: "standalone" }),
  compressHTML: true,
  server: { host: true, port: 4321 },
  integrations: [
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname.replace(/\/$/, "") || "/";
        return path !== "/sabad" && !path.startsWith("/pardakht") && !path.startsWith("/api");
      },
    }),
  ],
});
