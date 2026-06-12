import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// El proxy evita CORS en desarrollo: el cliente llama a /api y Vite reenvía al backend.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5210",
        changeOrigin: true,
      },
    },
  },
});
