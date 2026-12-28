import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Written by `npm run bump` before each publish.
const version = readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim();

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // The fonts are kept too, so the game looks the same with no connection.
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png}'] },
      includeAssets: ['icon-192.png', 'apple-touch-icon.png', 'favicon.png'],
      manifest: {
        name: 'Below 10',
        short_name: 'Below 10',
        description: 'Get your hand below 10, then declare.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#07140f',
        theme_color: '#07140f',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
