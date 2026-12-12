import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      disable: true,
      registerType: 'autoUpdate',
      manifest: {
        name: 'Hubli Patidar Connect',
        short_name: 'Patidar Connect',
        theme_color: '#5C1031',
        background_color: '#FFF8FB',
        display: 'standalone',
      },
    }),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
