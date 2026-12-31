import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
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
        includeAssets: ['icon.svg', 'apple-touch-icon.png'],
        manifest: {
          id: '/',
          name: 'ChemAtlas — Bảng Tuần Hoàn & Sổ Tay Hóa Học',
          short_name: 'ChemAtlas',
          description:
            'Bảng tuần hoàn 118 nguyên tố tương tác, cân bằng phương trình, máy tính hóa học và sổ tay công thức dùng được ngoại tuyến.',
          theme_color: '#0f766e',
          background_color: '#f8fafc',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          lang: 'vi',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          globIgnores: ['assets/aistudio/**'],
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/robots\.txt$/,
            /^\/sitemap\.xml$/,
            /^\/google[a-z0-9]+\.html$/i,
          ],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/pubchem\.ncbi\.nlm\.nih\.gov\/rest\/pug\/compound\/.*\/PNG/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'pubchem-structure-png-cors-v2',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/[a-z0-9-]+\.wikipedia\.org\/api\/rest_v1\/page\/summary\//i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'wikipedia-compound-summary',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Exclude conversation media attachments (public/assets/aistudio/) from
      // production web & Android APK bundles without touching source files.
      {
        name: 'exclude-aistudio-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const aistudioDistDir = path.resolve(__dirname, 'dist/assets/aistudio');
          if (fs.existsSync(aistudioDistDir)) {
            fs.rmSync(aistudioDistDir, {recursive: true, force: true});
          }
        },
      },
      // Inject <link rel="preload"> for critical Latin + Vietnamese UI & heading
      // webfonts so fonts arrive in parallel with JS and render with zero swap.
      {
        name: 'preload-critical-fonts',
        apply: 'build',
        transformIndexHtml: {
          order: 'post',
          handler(html, ctx) {
            if (!ctx.bundle) {
              return html;
            }
            const criticalPrefixes = [
              'assets/be-vietnam-pro-latin-400-normal-',
              'assets/be-vietnam-pro-vietnamese-400-normal-',
              'assets/be-vietnam-pro-latin-600-normal-',
              'assets/be-vietnam-pro-vietnamese-600-normal-',
              'assets/be-vietnam-pro-latin-700-normal-',
              'assets/be-vietnam-pro-vietnamese-700-normal-',
              'assets/bricolage-grotesque-latin-700-normal-',
              'assets/bricolage-grotesque-vietnamese-700-normal-',
            ];
            const assetNames = Object.keys(ctx.bundle);
            const tags = criticalPrefixes
              .map((prefix) => assetNames.find((name) => name.startsWith(prefix) && name.endsWith('.woff2')))
              .filter((name): name is string => Boolean(name))
              .map((name) => ({
                tag: 'link',
                attrs: {
                  rel: 'preload',
                  as: 'font',
                  type: 'font/woff2',
                  href: `/${name}`,
                  crossorigin: '',
                },
                injectTo: 'head' as const,
              }));
            return tags.length > 0 ? {html, tags} : html;
          },
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/katex')) return 'katex';
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react')) return 'icons';
          },
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
