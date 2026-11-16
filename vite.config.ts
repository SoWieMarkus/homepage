import { execSync } from "node:child_process";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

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

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD_REV__: JSON.stringify(buildRev()),
  },
  build: {
    target: "es2022",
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
