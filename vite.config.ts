import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vitest/config";

/**
 * Link previews need absolute URLs, so og:image is made absolute and og:url plus a
 * canonical link are added. SITE_URL overrides the default domain.
 */
function siteUrl(): Plugin {
  const base = (process.env.SITE_URL || "https://sowiemark.us").replace(/\/$/, "");
  return {
    name: "site-url",
    transformIndexHtml(html) {
      if (!base) return html;
      return {
        html: html.replace(`content="/og.png"`, `content="${base}/og.png"`),
        tags: [
          { tag: "meta", attrs: { property: "og:url", content: `${base}/` }, injectTo: "head" },
          { tag: "link", attrs: { rel: "canonical", href: `${base}/` }, injectTo: "head" },
        ],
      };
    },
  };
}

export default defineConfig({
  plugins: [react(), siteUrl()],
  build: {
    target: "es2022",
    // the lazy World chunk is three.js (~300 kB gzip) and is meant to be one piece
    chunkSizeWarningLimit: 1100,
  },
  // pre-bundle the 3D stack up front; discovering it lazily makes Vite
  // re-optimise mid-session and load a second copy of React
  optimizeDeps: {
    include: ["three", "@react-three/fiber", "@react-three/drei", "lenis", "zustand"],
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
