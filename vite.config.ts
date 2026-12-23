import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  base: "./",
  publicDir: "public",
  resolve: {
    alias: {
      "@core": path.resolve(__dirname, "src/core"),
      "@platforms": path.resolve(__dirname, "src/platforms"),
      "@ui": path.resolve(__dirname, "src/ui"),
    },
  },
  build: {
    outDir: "dist",
    assetsDir: "assets",
    target: ["es2018", "chrome76"],
    cssTarget: "chrome76",
    sourcemap: true,
    emptyOutDir: true,
  },
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
