import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  vite: {
    base: "/ZARE.FARM/",
    plugins: [
      VitePWA({
        outDir: ".output/public",
        strategies: "generateSW",
        injectRegister: null,
        registerType: "autoUpdate",
        devOptions: { enabled: false },
        manifest: false,
        workbox: {
          navigateFallback: "_shell.html",
          globPatterns: ["**/*.{html,js,css,png,svg,woff2,json}"],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                request.mode === "navigate" &&
                !url.pathname.startsWith("/~oauth") &&
                url.origin === self.location.origin,
              handler: "NetworkFirst",
              options: { networkTimeoutSeconds: 4 },
            },
            {
              urlPattern: ({ url }) =>
                url.origin === self.location.origin &&
                /\/assets\/.*[-.][a-zA-Z0-9_-]{8,}\.(js|css|woff2)$/.test(url.pathname),
              handler: "CacheFirst",
              options: { cacheName: "zare-hashed-assets" },
            },
          ],
        },
      }),
    ],
  },
  tanstackStart: {
    spa: { enabled: true },
    server: { entry: "server" },
  },
});
