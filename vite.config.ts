import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  base: './',
  // Every publish gets its own number, so you can tell which one a phone is running.
  define: { __APP_VERSION__: JSON.stringify(process.env.GITHUB_RUN_NUMBER ? version.replace(/\d+$/, process.env.GITHUB_RUN_NUMBER) : version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192.png'],
      manifest: {
        name: 'Below 10',
        short_name: 'Below 10',
        description: 'Get your hand below 10, then declare.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#12131c',
        theme_color: '#12131c',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
