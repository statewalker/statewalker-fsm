// PROTOTYPE: `pnpm dev` serves the layouts; `pnpm build` writes one self-contained dist/index.html.
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
    dedupe: ["react", "react-dom"],
  },
  // The process (engine + product-report package) is imported from the sibling explorer prototype.
  // A fixed, non-default port: 5173 is shared with other Vite apps, and a service worker one of
  // them registered on localhost:5173 intercepts this app's requests (503s under /__cellb/).
  server: { port: 5288, strictPort: true, fs: { allow: [".."] } },
});
