import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function getPublicSsgRoutes(): string[] {
  const langs = ['', '/gu', '/hi'];
  const pages = [
    '',
    '/about',
    '/events',
    '/gallery',
    '/wadi',
    '/committee',
    '/contact',
    '/download',
    '/privacy',
    '/terms',
  ];
  const routes = new Set<string>(['/404']);
  for (const prefix of langs) {
    for (const page of pages) {
      routes.add(`${prefix}${page}` || '/');
    }
  }
  try {
    const raw = readFileSync(resolve(__dirname, 'src', 'generated', 'publicData.json'), 'utf8');
    const parsed = JSON.parse(raw) as { events?: Array<{ slug?: string }> };
    for (const ev of parsed.events ?? []) {
      if (ev.slug) {
        for (const prefix of langs) {
          routes.add(`${prefix}/events/${ev.slug}`);
        }
      }
    }
  } catch {
    // Optional public events
  }
  return [...routes];
}

const PUBLIC_SSG_ROUTES = getPublicSsgRoutes();

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [
    react(),
    VitePWA({
      disable: process.env.CAPACITOR_BUILD === 'true',
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,woff2,png,svg}'],
        globIgnores: ['fonts/pdf/**'],
        navigateFallback: null,
      },
      manifest: {
        name: 'Hubli Patidar Connect',
        short_name: 'Patidar Connect',
        theme_color: '#5C1031',
        background_color: '#FFF8FB',
        display: 'standalone',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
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
        assetsInlineLimit: 0,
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
