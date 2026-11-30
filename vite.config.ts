import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  const isGitHubPages = process.env.GITHUB_ACTIONS === 'true';

  return {
    base: isGitHubPages ? '/Kagero-Spireh/' : './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'assets/aistudio/Kagero_Spire__Dungeonfall_beneath_Neon_Skies_ff49f838.png',
        ],
        manifest: {
          id: './',
          name: 'Kagero Spire — Adaptive 3D Dungeon',
          short_name: 'KageroSpire',
          description:
            '15-level 3D cel-shaded anime dungeon crawler with adaptive AI, custom visual themes, and escape extraction.',
          theme_color: '#07060f',
          background_color: '#07060f',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone'],
          orientation: 'any',
          categories: ['games', 'entertainment'],
          start_url: './',
          scope: './',
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
          globIgnores: ['**/Kagero-Spire-Game.html'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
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
      // "/src/assets/images/..." still resolve in production builds. Do not remove.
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
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }

          // Emit a self-contained single-file offline HTML bundle downloadable on any device
          try {
            const assetsDir = path.resolve(distDir, 'assets');
            let cssText = '';
            if (fs.existsSync(assetsDir)) {
              const cssFiles = fs
                .readdirSync(assetsDir)
                .filter((f) => f.endsWith('.css'));
              cssText = cssFiles
                .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
                .join('\n')
                .replace(/<\/style/gi, '<\\/style');
            }

            const logoPath = path.resolve(
              __dirname,
              'public/assets/aistudio/Kagero_Spire__Dungeonfall_beneath_Neon_Skies_ff49f838.png',
            );
            const logoDataUri = fs.existsSync(logoPath)
              ? `data:image/png;base64,${fs.readFileSync(logoPath).toString('base64')}`
              : '';

            const result = esbuild.buildSync({
              entryPoints: [path.resolve(__dirname, 'src/standaloneEntry.tsx')],
              bundle: true,
              minify: true,
              format: 'iife',
              platform: 'browser',
              target: ['es2020'],
              jsx: 'automatic',
              write: false,
              define: {
                'process.env.NODE_ENV': '"production"',
                'import.meta.env.BASE_URL': '"./"',
              },
            });

            const jsText = (result.outputFiles?.[0]?.text ?? '').replace(
              /<\/script/gi,
              '<\\/script',
            );

            const standaloneHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Kagero Spire — Offline 3D Dungeon Crawler</title>
    <style>${cssText}</style>
  </head>
  <body class="bg-[#07060f] text-slate-100 overflow-hidden select-none">
    <div id="root"></div>
    <script>window.__KAGERO_LOGO_DATA_URI__ = ${JSON.stringify(logoDataUri)};</script>
    <script>${jsText}</script>
  </body>
</html>`;

            fs.writeFileSync(
              path.join(distDir, 'Kagero-Spire-Game.html'),
              standaloneHtml,
              'utf8',
            );
            const publicDir = path.resolve(__dirname, 'public');
            if (fs.existsSync(publicDir)) {
              fs.writeFileSync(
                path.join(publicDir, 'Kagero-Spire-Game.html'),
                standaloneHtml,
                'utf8',
              );
            }
          } catch (err) {
            console.warn('Standalone HTML bundle generation skipped:', err);
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
