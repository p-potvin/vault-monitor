import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import { createHtmlPlugin } from 'vite-plugin-html';
import pkg from './package.json' assert { type: 'json' };

const monitorApiTarget = process.env.VITE_MONITOR_API_TARGET ?? "https://api.vaultwares.ca";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    createHtmlPlugin({
      pages: [
        { filename: 'index.html', template: 'index.html', injectOptions: { data: { appVersion: pkg.version } } },
        // The Timeline's full-screen page: its own address, the same bundled theme.
        { filename: 'time-machine.html', template: 'time-machine.html', injectOptions: { data: { appVersion: pkg.version } } },
      ],
      minify: {
        collapseWhitespace: true,
        keepClosingSlash: true,
        removeComments: false,
        removeRedundantAttributes: true,
        removeScriptTypeAttributes: true,
        removeStyleLinkTypeAttributes: true,
        useShortDoctype: true,
        minifyCSS: true,
      },
    })
  ],
  publicDir: "public",

  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@vaultwares-themes": fileURLToPath(new URL("./vaultwares-themes", import.meta.url))
    }
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: false,
    proxy: {
      "/monitor": {
        target: monitorApiTarget,
        changeOrigin: true,
        secure: false
      },
      "/api": {
        target: monitorApiTarget,
        changeOrigin: true,
        secure: false
      },
      "/projects": {
        target: monitorApiTarget,
        changeOrigin: true,
        secure: false
      }
    }
  }
});
