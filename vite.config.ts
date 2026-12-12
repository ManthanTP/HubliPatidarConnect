import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const PUBLIC_SSG_ROUTES = ['/', '/about', '/gu', '/gu/about', '/hi', '/hi/about', '/404'];

export default defineConfig(({ isSsrBuild }) => ({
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
  build: isSsrBuild
    ? undefined
    : {
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (!id.includes('node_modules')) return undefined;
              const normalized = id.replace(/\\/g, '/');
              if (
                normalized.includes('/node_modules/react/') ||
                normalized.includes('/node_modules/react-dom/') ||
                normalized.includes('/node_modules/react-router') ||
                normalized.includes('/node_modules/scheduler/')
              ) {
                return 'vendor-react';
              }
              if (normalized.includes('/node_modules/@supabase/')) return 'vendor-supabase';
              if (
                normalized.includes('/node_modules/framer-motion/') ||
                normalized.includes('/node_modules/motion-')
              ) {
                return 'vendor-motion';
              }
              if (normalized.includes('/node_modules/@tanstack/react-query/')) {
                return 'vendor-query';
              }
              if (
                normalized.includes('/node_modules/react-hook-form/') ||
                normalized.includes('/node_modules/zod/') ||
                normalized.includes('/node_modules/@hookform/')
              ) {
                return 'vendor-forms';
              }
              if (
                normalized.includes('/node_modules/@radix-ui/react-dialog/') ||
                normalized.includes('/node_modules/@radix-ui/react-tabs/') ||
                normalized.includes('/node_modules/@radix-ui/react-switch/') ||
                normalized.includes('/node_modules/@radix-ui/react-tooltip/')
              ) {
                return 'vendor-radix';
              }
              if (
                normalized.includes('/node_modules/i18next') ||
                normalized.includes('/node_modules/react-i18next')
              ) {
                return 'vendor-i18n';
              }
              return undefined;
            },
          },
        },
      },
  ssgOptions: {
    includedRoutes() {
      return PUBLIC_SSG_ROUTES;
    },
  },
}));
