import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/AgroConecta/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'AgroConecta RD',
        short_name: 'AgroConecta',
        description: 'Plataforma inteligente de conexión agrocomercial en República Dominicana',
        theme_color: '#14532d',
        background_color: '#f7f6f2',
        display: 'standalone',
        start_url: '/AgroConecta/',
        scope: '/AgroConecta/',
        lang: 'es-DO',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    globals: true,
  },
});
