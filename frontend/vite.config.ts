import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/process": "http://localhost:4000",
      "/jobs": "http://localhost:4000",
      "/health": "http://localhost:4000",
    },
  },
});
