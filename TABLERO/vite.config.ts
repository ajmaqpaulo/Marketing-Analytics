import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  server: {
    // 5173 y 5174 los toma cualquier otro proyecto con Vite. Sin
    // strictPort, Vite saltaba en silencio al siguiente libre y el
    // portafolio, que apunta a este puerto, abria la otra app.
    port: 5179,
    strictPort: true,
    open: true,
  },
  build: {
    outDir: "dist",
    sourcemap: true,
    target: "es2022",
  },
});
