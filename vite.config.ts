import { execSync } from "node:child_process";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vitest/config";

function buildRev(): string {
  if (process.env.BUILD_REV) return process.env.BUILD_REV.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "local";
  }
}

/**
 * Link previews need absolute URLs. With SITE_URL set (e.g. https://example.com),
 * og:image becomes absolute and og:url is added.
 */
function siteUrl(): Plugin {
  const base = process.env.SITE_URL?.replace(/\/$/, "");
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
  define: {
    __BUILD_REV__: JSON.stringify(buildRev()),
  },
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
