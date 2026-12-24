import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

function manualChunks(id: string): string | undefined {
  const normalized = id.replace(/\\/g, "/");

  if (normalized.includes("/socket.io-client/")) {
    return "socket-vendor";
  }
  if (normalized.includes("/lucide-react/")) {
    return "ui-vendor";
  }

  return undefined;
}

export default defineConfig(({ mode }) => {
  const port = loadEnv(mode, process.cwd(), "FLOWSTATE_").FLOWSTATE_API_PORT || "4000";
  const target = `http://localhost:${Number(port)}`;
  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src")
      }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks
        }
      }
    },
    server: {
      fs: {
        allow: [path.resolve(__dirname, "..")]
      },
      proxy: {
        "/api": {
          target,
          changeOrigin: true
        },
        "/socket.io": {
          target,
          changeOrigin: true,
          ws: true
        }
      }
    }
  };
});
