import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: process.env.GITHUB_ACTIONS === "true" ? "/ad-checker/" : "/",
  plugins: [react(), tailwindcss()],
  server: { host: "127.0.0.1", port: 5500, strictPort: true },
});
