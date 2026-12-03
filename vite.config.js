import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// base './' lets the same build work on GitHub Pages (served from /<repo>/) or any other host.
export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      // NO_PWA=1 builds without the service worker (used for one-file previews).
      disable: process.env.NO_PWA === '1',
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'DMJK NYE 2027 Tickets',
        short_name: 'NYE Tickets',
        description: 'Ticket counter app for the Don Mills Jamatkhana New Year\'s Eve celebration',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FEF6E8',
        theme_color: '#3B1E5A',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // Cache the app shell so it opens instantly. Sales data will never be served from this cache.
        globPatterns: ['**/*.{js,css,html,svg,png,json}'],
        runtimeCaching: [
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i, handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 10, maxAgeSeconds: 31536000 } } }
        ]
      }
    })
  ]
});
