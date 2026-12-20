import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// The app is a PWA: on iPhone open it in Safari → Share → "Add to Home Screen";
// on Android Chrome offers "Install app". Everything is cached, so it works offline.
export default defineConfig({
  base: "./",
  server: { port: 5181 },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "לימוד יומי",
        short_name: "לימוד יומי",
        description: "לימוד יומי: פסוקים, זוהר, השראה ומדיטציה",
        lang: "he",
        dir: "rtl",
        display: "standalone",
        orientation: "portrait",
        background_color: "#0b0b0d",
        theme_color: "#0b0b0d",
        start_url: ".",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // the pages, the lists, the Ashurit fonts, the pictures and pdf.js: all of it, for offline use
        globPatterns: ["**/*.{js,css,html,json,ttf,jpg,jpeg,png,svg}"],
        // the meditation files (~35 MB) are not part of the install: they are saved as they are fetched
        // (src/main.tsx fetches them all in the background after the app opens)
        globIgnores: ["med/**"],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes("/med/"),
            handler: "CacheFirst",
            options: { cacheName: "meditations", rangeRequests: true, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts", expiration: { maxEntries: 30 } },
          },
        ],
      },
    }),
  ],
});
