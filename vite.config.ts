import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: false,
        workbox: {
          cacheId: 'ml-243-v2',
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: null,
          globPatterns: [
            '**/*.{js,css,ico,svg,woff,woff2}',
            'pwa-*.png',
            'apple-touch-icon.png',
            'icon-header.png',
            'favicon-*.png',
          ],
          globIgnores: ['**/assets/aistudio/**', '**/dev-dist/**', '**/sw.js', '**/workbox-*.js'],
          runtimeCaching: [
            {
              // Network-first for HTML pages so installed PWAs always fetch fresh entry HTML & chunk hashes
              urlPattern: ({request}) =>
                request.mode === 'navigate' || request.destination === 'document',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'ml-243-html-v2',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // Network-first for manifest and JSON/schedule data
              urlPattern: /\.(?:webmanifest|json)$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'ml-243-data-v2',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 15,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // Stale-while-revalidate for JS/CSS chunks to prevent white screen on stale hashes
              urlPattern: ({request}) =>
                request.destination === 'script' || request.destination === 'style',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'ml-243-assets-v2',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 14,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'ml-243-google-fonts-v2',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'ml-243-gstatic-fonts-v2',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
