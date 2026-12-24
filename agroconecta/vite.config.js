import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/AgroConecta/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'AgroConecta RD',
        short_name: 'AgroConecta',
        description: 'Plataforma inteligente de conexión agrocomercial en República Dominicana',
        theme_color: '#14532d',
        background_color: '#f7f6f2',
        display: 'standalone',
      },
    }),
  ],
});
