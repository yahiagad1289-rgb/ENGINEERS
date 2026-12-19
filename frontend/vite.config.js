import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Smart Bike Rental',
        short_name: 'SmartBike',
        display: 'standalone',
        theme_color: '#B8812A',
        background_color: '#F7F5F0',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        navigateFallback: null,
        runtimeCaching: [
          // Use the offline page only when a navigation request fails.
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            method: 'GET',
            handler: 'NetworkOnly',
            options: {
              precacheFallback: {
                fallbackURL: '/offline.html',
              },
            },
          },
          // Cache GET requests only for these explicitly selected API endpoints.
          {
            urlPattern:
              /^https?:\/\/[^/]+\/api\/(?:stations|bikes|users\/me|rentals\/history)\/?(?:\?.*)?$/,
            method: 'GET',
            handler: 'NetworkFirst',
          },
          // Cache GET requests only for standard OpenStreetMap raster tiles.
          {
            urlPattern:
              /^https:\/\/(?:[abc]\.)?tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png(?:\?.*)?$/i,
            method: 'GET',
            handler: 'StaleWhileRevalidate',
          },
        ],
      },
    }),
  ],
})
